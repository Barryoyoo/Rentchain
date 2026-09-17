const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

/**
 * SuperAdmin Only: Full System Telemetry & Activity Audit Logs
 */
router.get('/audit-logs', requireRole(['superadmin']), async (req, res) => {
  try {
    const query = {};
    ['user_id', 'action', 'resource_type'].forEach(k => {
      if (req.query[k] && req.query[k] !== 'all') {
        query[k] = req.query[k];
      }
    });

    const limit = Math.min(500, +(req.query.limit) || 150);
    const logs = await db.collection('audit_logs')
      .find(query, { projection: { _id: 0 } })
      .sort({ created_at: -1 })
      .limit(limit)
      .toArray();

    res.json(logs);
  } catch (err) {
    res.status(500).json({ detail: 'Failed to retrieve system audit logs', error: err.message });
  }
});

module.exports = router;