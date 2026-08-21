const express = require('express');
const crypto = require('crypto');
const { db } = require('../../db');
const { sendEmail } = require('../../utils/helpers');
const router = express.Router();

router.post('/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await db.collection('users').findOne({ email: email.toLowerCase() });
    if (!user) return res.json({ message: 'If an account exists, a reset link has been sent' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenExpires = new Date(Date.now() + 15 * 60 * 1000);
    await db.collection('users').updateOne({ _id: user._id }, { $set: { reset_token: resetToken, reset_token_expires: tokenExpires } });

    const company = await db.collection('companies').findOne({ company_id: user.company_id });
    const subdomain = company?.subdomain || 'www';
    let host = req.hostname;
    if (host.includes('localhost')) host = `${subdomain}.localhost:3000`;
    else host = `${subdomain}.${host.replace(/^([^.]+\.)/, '')}`;

    const protocol = req.protocol === 'https' || req.secure || req.hostname !== 'localhost' ? 'https' : 'http';
    const resetUrl = `${protocol}://${host}/reset-password?token=${resetToken}`;

    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request - RentChain',
      html: `<p>Reset password link: <a href="${resetUrl}">Reset Here</a></p>`
    });
    res.json({ message: 'If an account exists, a reset link has been sent' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;