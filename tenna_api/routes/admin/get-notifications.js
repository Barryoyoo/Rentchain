const express = require('express');
const { db } = require('../../db');
const { authenticate } = require('../../middleware/auth');
const router = express.Router();

router.get('/notifications', authenticate, async (req, res) => {
  try {
    const acc = await db.collection('tenant_accounts').findOne({ user_id: req.user.user_id });
    const query = { $or: [{ user_id: req.user.user_id }] };
    if (acc) query.$or.push({ tenant_id: acc.tenant_id });
    const notifications = await db.collection('notifications').find(query).sort({ created_at: -1 }).toArray();
    res.json(notifications);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;