const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/users', requireRole(['admin']), async (req, res) => {
  const query = {};
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  if (req.query.status) query.status = req.query.status;
  if (req.query.role) query.role = req.query.role;
  const users = await db.collection('users').find(query, { projection: { password_hash: 0, totp_secret: 0, _id: 0 } }).toArray();
  res.json(users);
});

module.exports = router;