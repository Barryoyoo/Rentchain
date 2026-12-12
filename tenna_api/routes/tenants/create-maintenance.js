const express = require('express');
const { db } = require('../../db');
const { generateUUID } = require('../../utils/helpers');
const { authenticate, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.post('/maintenance', authenticate, async (req, res) => {
  try {
    const { property_id, title, description, priority, category } = req.body;
    let tenantId = req.body.tenant_id;
    let companyId = req.user.company_id;

    if (req.user.role === 'tenant') {
      const tenant = await getTenantForUser(req.user);
      if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
      tenantId = tenant.tenant_id;
      companyId = tenant.company_id;
    }

    const reqId = generateUUID('maint');
    const doc = {
      request_id: reqId, company_id: companyId, property_id, tenant_id: tenantId,
      title, description, priority, category, status: 'pending', created_at: new Date(), updated_at: new Date()
    };
    await db.collection('maintenance_requests').insertOne(doc);
    res.json(doc);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;