const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/users/:user_id', requireRole(['admin']), async (req, res) => {
  const query = { user_id: req.params.user_id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const u = await db.collection('users').findOne(query, { projection: { password_hash: 0, totp_secret: 0, _id: 0 } });
  if (!u) return res.status(404).json({ detail: 'Not found' });
  res.json(u);
});

module.exports = router;