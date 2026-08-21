const express = require('express');
const { db } = require('../../db');
const { authenticate, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.get('/tenants/me', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
    const p = await db.collection('properties').findOne({ property_id: tenant.property_id });
    tenant.property_title = p?.title || 'Unknown';
    res.json(tenant);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;