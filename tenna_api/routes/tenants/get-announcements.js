const express = require('express');
const { db } = require('../../db');
const { authenticate, getAgentPropertyIds, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.get('/communities', authenticate, async (req, res) => {
  const query = {};
  if (req.user.role === 'superadmin') {}
  else if (req.user.role === 'tenant') {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
    query.property_id = tenant.property_id;
  } else {
    query.company_id = req.user.company_id;
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req) || [];
      query.property_id = { $in: agentPropIds };
    }
  }

  const list = await db.collection('community_announcements').find(query).sort({ created_at: -1 }).toArray();
  for (const c of list) {
    const p = await db.collection('properties').findOne({ property_id: c.property_id });
    c.property_title = p?.title || 'Unknown';
  }
  res.json(list);
});

module.exports = router;