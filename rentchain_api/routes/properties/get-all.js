const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/properties', requireRole(['agent', 'admin']), async (req, res) => {
  const query = {};
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  if (req.user.role === 'agent') query.owner_id = req.user.user_id;
  const properties = await db.collection('properties').find(query, { projection: { _id: 0 } }).toArray();
  res.json(properties);
});

module.exports = router;