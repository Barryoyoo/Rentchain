const express = require('express');
const jwt = require('jsonwebtoken');
const { db } = require('../../db');
const { createAccessToken, JWT_SECRET } = require('../../utils/helpers');
const router = express.Router();

router.post('/auth/refresh', async (req, res) => {
  const rt = req.cookies.refresh_token;
  if (!rt) return res.status(401).json({ detail: 'Missing refresh token' });
  try {
    const payload = jwt.verify(rt, JWT_SECRET);
    if (payload.type !== 'refresh') throw new Error('Invalid type');
    const user = await db.collection('users').findOne({ user_id: payload.sub }, { projection: { email: 1, role: 1 } });
    if (!user) return res.status(401).json({ detail: 'User not found' });
    res.cookie('access_token', createAccessToken(payload.sub, user.email, user.role), { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 86400000, path: '/' });
    res.json({ message: 'Token refreshed' });
  } catch (err) { res.status(401).json({ detail: 'Invalid refresh token' }); }
});

module.exports = router;