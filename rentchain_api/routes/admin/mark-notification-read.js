const express = require('express');
const { db } = require('../../db');
const { authenticate } = require('../../middleware/auth');
const router = express.Router();

router.put('/notifications/:id/read', authenticate, async (req, res) => {
  try {
    const acc = await db.collection('tenant_accounts').findOne({ user_id: req.user.user_id });
    const userIds = [req.user.user_id];
    const tenantIds = acc ? [acc.tenant_id] : [];

    const notif = await db.collection('notifications').findOne({ notification_id: req.params.id });
    if (!notif) return res.status(404).json({ detail: 'Notification not found' });

    const isOwned = (notif.user_id && userIds.includes(notif.user_id)) || (notif.tenant_id && tenantIds.includes(notif.tenant_id));
    if (!isOwned) return res.status(403).json({ detail: 'Unauthorized' });

    await db.collection('notifications').updateOne({ notification_id: req.params.id }, { $set: { status: 'read' } });
    res.json({ message: 'Marked as read' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;