const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/tenants/:id', requireRole(['agent', 'admin']), async (req, res) => {
  const query = { tenant_id: req.params.id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const t = await db.collection('tenants').findOne(query, { projection: { _id: 0 } });
  if (!t) return res.status(404).json({ detail: 'Not found' });
  const p = await db.collection('properties').findOne({ property_id: t.property_id });
  t.property_title = p?.title || 'Unknown';
  res.json(t);
});

module.exports = router;