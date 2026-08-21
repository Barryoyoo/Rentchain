const express = require('express');
const otplib = require('otplib');
const { db } = require('../../db');
const { authenticate } = require('../../middleware/auth');
const router = express.Router();

const verifyOTP = (token, secret) => {
  if (otplib.verify) return otplib.verify({ token, secret });
  if (otplib.authenticator?.check) return otplib.authenticator.check(token, secret);
  throw new Error('otplib failure');
};

router.post('/auth/2fa/verify', authenticate, async (req, res) => {
  try {
    const user = await db.collection('users').findOne({ user_id: req.user.user_id });
    if (!user.pending_totp_secret) return res.status(400).json({ detail: 'No 2FA setup in progress' });
    const isValid = verifyOTP(req.body.code, user.pending_totp_secret);
    if (!isValid) return res.status(400).json({ detail: 'Invalid code' });

    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { totp_secret: user.pending_totp_secret, has_2fa: true }, $unset: { pending_totp_secret: "" } });
    res.json({ message: '2FA enabled' });
  } catch (err) { res.status(500).json({ detail: 'Verification failed' }); }
});

module.exports = router;