const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const { workQueue } = require('../../utils/queue');
const logger = require('../../utils/logger');

const router = express.Router();

/**
 * @openapi
 * /api/admin/dlq:
 *   get:
 *     summary: Retrieve Dead Letter Queue (DLQ) jobs
 *     tags: [Admin, Operations]
 *     security:
 *       - bearerAuth: []
 */
router.get('/admin/dlq', requireRole(['admin', 'superadmin']), async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ detail: 'Database unavailable' });
    }

    const { status = 'unresolved', page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    const [jobs, total] = await Promise.all([
      db.collection('dead_letter_jobs')
        .find(query)
        .sort({ failed_at: -1 })
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      db.collection('dead_letter_jobs').countDocuments(query)
    ]);

    res.json({
      data: jobs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      },
      queue_stats: workQueue.getStats()
    });
  } catch (err) {
    logger.error(`Failed to fetch DLQ jobs: ${err.message}`);
    res.status(500).json({ detail: err.message });
  }
});

/**
 * @openapi
 * /api/admin/dlq/{id}/retry:
 *   post:
 *     summary: Retry a failed background job from DLQ
 *     tags: [Admin, Operations]
 *     security:
 *       - bearerAuth: []
 */
router.post('/admin/dlq/:id/retry', requireRole(['admin', 'superadmin']), async (req, res) => {
  try {
    const { id } = req.params;
    const newJobId = await workQueue.retryDlqJob(id);
    logger.info(`DLQ job ${id} manually retried by admin ${req.user.user_id} (New Job: ${newJobId})`);
    res.json({
      message: 'DLQ job re-queued for execution',
      dlq_id: id,
      new_job_id: newJobId
    });
  } catch (err) {
    logger.error(`Failed to retry DLQ job ${req.params.id}: ${err.message}`);
    res.status(err.message.includes('not found') ? 404 : 500).json({ detail: err.message });
  }
});

/**
 * @openapi
 * /api/admin/dlq/{id}:
 *   delete:
 *     summary: Dismiss or resolve a DLQ job
 *     tags: [Admin, Operations]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/admin/dlq/:id', requireRole(['admin', 'superadmin']), async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.collection('dead_letter_jobs').updateOne(
      { job_id: id },
      { $set: { status: 'dismissed', dismissed_by: req.user.user_id, dismissed_at: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ detail: 'DLQ job not found' });
    }

    res.json({ message: 'DLQ job marked as dismissed' });
  } catch (err) {
    logger.error(`Failed to dismiss DLQ job ${req.params.id}: ${err.message}`);
    res.status(500).json({ detail: err.message });
  }
});

module.exports = router;
