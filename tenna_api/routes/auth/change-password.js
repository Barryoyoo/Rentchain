const express = require('express');
const { db } = require('../../db');
const { hashPassword, verifyPassword } = require('../../utils/helpers');
const { authenticate, logAudit } = require('../../middleware/auth');
const router = express.Router();

router.post('/auth/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await db.collection('users').findOne({ user_id: req.user.user_id });
    if (!user) return res.status(401).json({ detail: 'User not found' });
    if (!(await verifyPassword(currentPassword, user.password_hash))) return res.status(401).json({ detail: 'Current password is incorrect' });
    const newHash = await hashPassword(newPassword);
    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { password_hash: newHash, updated_at: new Date() } });
    await logAudit(req.user.user_id, req.user.email, 'password_change', 'auth', null, {}, req.ip);
    res.json({ message: 'Password updated successfully' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;