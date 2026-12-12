const express = require('express');
const { db } = require('../../db');
const { formatBillingMessage } = require('../../utils/helpers');
const { requireRole, getAgentPropertyIds } = require('../../middleware/auth');
const { workQueue } = require('../../utils/queue');
const router = express.Router();

router.post('/tenants/:id/send-bill', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = { tenant_id: req.params.id };
    if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
    const tenant = await db.collection('tenants').findOne(query);
    if (!tenant) return res.status(404).json({ detail: 'Tenant not found' });

    const propQuery = { property_id: tenant.property_id };
    if (req.user.role !== 'superadmin') propQuery.company_id = req.user.company_id;
    const property = await db.collection('properties').findOne(propQuery);
    if (!property) return res.status(404).json({ detail: 'Property not found' });

    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req) || [];
      if (!agentPropIds.includes(tenant.property_id)) return res.status(403).json({ detail: 'Unauthorized' });
    }

    const phone = tenant.phone_number || tenant.phone;
    if (!phone) return res.status(400).json({ detail: 'Tenant has no phone number' });

    const owner = property.owner_id ? await db.collection('users').findOne({ user_id: property.owner_id }) : null;
    const now = new Date();
    const dueDate = new Date(now.getFullYear(), now.getMonth(), property.billing_date || 5);
    if (dueDate < now) dueDate.setMonth(dueDate.getMonth() + 1);

    const message = formatBillingMessage(tenant, property, owner, now, dueDate);
    const jobId = workQueue.enqueueSMS(phone, message);
    res.json({ message: 'Bill notification queued successfully', job_id: jobId });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;