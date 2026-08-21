const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.post('/communities/:id/maintenance', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    await db.collection('maintenance_requests').updateOne({ request_id: req.params.id }, { $set: { status: req.body.status, updated_at: new Date() } });
    res.json({ message: 'Request status updated' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;