const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.put('/inquiries/:id/status', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    await db.collection('inquiries').updateOne({ inquiry_id: req.params.id }, { $set: { status: req.body.status } });
    res.json({ message: 'Status updated' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;