const express = require('express');
const { db } = require('../../db');
const { requireRole, logAudit } = require('../../middleware/auth');
const router = express.Router();

router.put('/settings/system', requireRole(['superadmin']), async (req, res) => {
  try {
    const updateData = { ...req.body, updated_at: new Date() };
    await db.collection('system_settings').updateOne({}, { $set: updateData }, { upsert: true });
    await logAudit(req.user.user_id, req.user.email, 'update_system_settings', 'system', 'global');
    res.json({ message: 'System settings updated' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;