const express = require('express');
const otplib = require('otplib');
const qrcode = require('qrcode');
const { db } = require('../../db');
const { authenticate } = require('../../middleware/auth');
const router = express.Router();

const generateSecret = () => {
  if (otplib.generateSecret) return otplib.generateSecret();
  if (otplib.authenticator?.generateSecret) return otplib.authenticator.generateSecret();
  throw new Error('otplib failure');
};
const generateURI = (account, issuer, secret) => {
  if (otplib.generateURI) return otplib.generateURI({ issuer, account, secret });
  if (otplib.authenticator?.keyuri) return otplib.authenticator.keyuri(account, issuer, secret);
  throw new Error('otplib failure');
};

router.post('/auth/2fa/setup', authenticate, async (req, res) => {
  try {
    const secret = generateSecret();
    const uri = generateURI(req.user.email, 'RentChain Kenya', secret);
    await db.collection('users').updateOne({ user_id: req.user.user_id }, { $set: { pending_totp_secret: secret } });
    res.json({ secret, qr_code: await qrcode.toDataURL(uri), provisioning_uri: uri });
  } catch (err) { res.status(500).json({ detail: 'Failed setup' }); }
});

module.exports = router;