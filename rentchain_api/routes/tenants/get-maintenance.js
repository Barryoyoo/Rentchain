const express = require('express');
const { db } = require('../../db');
const { requireRole, getAgentPropertyIds } = require('../../middleware/auth');
const router = express.Router();

router.get('/maintenance', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = {};
    if (req.user.role === 'superadmin') {}
    else {
      query.company_id = req.user.company_id;
      if (req.user.role === 'agent') {
        const agentPropIds = await getAgentPropertyIds(req) || [];
        query.property_id = { $in: agentPropIds };
      }
    }

    const requests = await db.collection('maintenance_requests').find(query).toArray();
    for (const r of requests) {
      const p = await db.collection('properties').findOne({ property_id: r.property_id });
      const t = await db.collection('tenants').findOne({ tenant_id: r.tenant_id });
      r.property_title = p?.title || 'Unknown';
      r.tenant_name = t?.name || 'Unknown';
    }
    res.json(requests);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;