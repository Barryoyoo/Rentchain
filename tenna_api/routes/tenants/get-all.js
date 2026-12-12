const express = require('express');
const { db } = require('../../db');
const { requireRole, getAgentPropertyIds } = require('../../middleware/auth');
const router = express.Router();

router.get('/tenants', requireRole(['agent', 'admin']), async (req, res) => {
  const query = {};
  if (req.user.role === 'superadmin') {}
  else {
    query.company_id = req.user.company_id;
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req) || [];
      query.property_id = { $in: agentPropIds };
    }
  }

  const tenants = await db.collection('tenants').find(query, { projection: { _id: 0 } }).toArray();
  for (const t of tenants) {
    const p = await db.collection('properties').findOne({ property_id: t.property_id });
    t.property_title = p?.title || 'Unknown';
  }
  res.json(tenants);
});

module.exports = router;