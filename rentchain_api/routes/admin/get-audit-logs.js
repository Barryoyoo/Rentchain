const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/audit-logs', requireRole(['admin']), async (req, res) => {
  const query = {};
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  ['user_id', 'action', 'resource_type'].forEach(k => { if (req.query[k]) query[k] = req.query[k]; });
  res.json(await db.collection('audit_logs').find(query, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(+(req.query.limit) || 100).toArray());
});

module.exports = router;