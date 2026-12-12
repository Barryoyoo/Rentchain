const express = require('express');
const { requireRole } = require('../../middleware/auth');
const { createDatabaseBackup, listBackups, restoreBackup } = require('../../utils/backup');
const router = express.Router();

/**
 * @openapi
 * /api/admin/backups:
 *   get:
 *     summary: Retrieve list of automated database snapshots and disaster recovery archives
 *     tags: [Admin, Operations]
 *     security:
 *       - bearerAuth: []
 */
router.get('/admin/backups', requireRole(['superadmin']), async (req, res) => {
  try {
    const backups = listBackups();
    res.json({ data: backups, count: backups.length });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

/**
 * @openapi
 * /api/admin/backups/create:
 *   post:
 *     summary: Create an immediate automated snapshot of critical platform collections
 *     tags: [Admin, Operations]
 *     security:
 *       - bearerAuth: []
 */
router.post('/admin/backups/create', requireRole(['superadmin']), async (req, res) => {
  try {
    const backup = await createDatabaseBackup();
    res.status(201).json({
      message: 'Database snapshot generated successfully',
      backup
    });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

/**
 * @openapi
 * /api/admin/backups/{name}/restore:
 *   post:
 *     summary: Restore database state from a verified snapshot
 *     tags: [Admin, Operations]
 *     security:
 *       - bearerAuth: []
 */
router.post('/admin/backups/:name/restore', requireRole(['superadmin']), async (req, res) => {
  try {
    const result = await restoreBackup(req.params.name);
    res.json({
      message: 'Database successfully restored from snapshot',
      result
    });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

module.exports = router;
