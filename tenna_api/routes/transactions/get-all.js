const express = require('express');
const { db } = require('../../db');
const { requireRole, getAgentPropertyIds } = require('../../middleware/auth');
const router = express.Router();

router.get('/transactions', requireRole(['agent', 'admin']), async (req, res) => {
  const query = {};
  if (req.user.role === 'superadmin') {}
  else {
    query.company_id = req.user.company_id;
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req);
      if (!agentPropIds || agentPropIds.length === 0) return res.json([]);
      query.property_id = { $in: agentPropIds };
    }
  }

  for (const k of ['property_id', 'tenant_id', 'status', 'transaction_type', 'payment_method']) {
    if (req.query[k]) query[k] = req.query[k];
  }
  const txns = await db.collection('transactions').find(query, { projection: { _id: 0 } }).toArray();
  for (const txn of txns) {
    const p = await db.collection('properties').findOne({ property_id: txn.property_id });
    const t = await db.collection('tenants').findOne({ tenant_id: txn.tenant_id });
    txn.property_title = p?.title || 'Unknown';
    txn.tenant_name = t?.name || 'Unknown';
  }
  res.json(txns);
});

module.exports = router;