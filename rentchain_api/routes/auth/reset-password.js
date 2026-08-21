const express = require('express');
const { db } = require('../../db');
const { hashPassword } = require('../../utils/helpers');
const { logAudit } = require('../../middleware/auth');
const router = express.Router();

router.post('/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) return res.status(400).json({ detail: 'Token and new password required' });
    const user = await db.collection('users').findOne({ reset_token: token, reset_token_expires: { $gt: new Date() } });
    if (!user) return res.status(400).json({ detail: 'Invalid or expired reset token' });

    const newHash = await hashPassword(newPassword);
    await db.collection('users').updateOne({ _id: user._id }, {
      $set: { password_hash: newHash, updated_at: new Date() },
      $unset: { reset_token: "", reset_token_expires: "" }
    });
    await logAudit(user.user_id, user.email, 'password_reset_via_email', 'auth', null, {}, req.ip);
    res.json({ message: 'Password has been successfully reset' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;