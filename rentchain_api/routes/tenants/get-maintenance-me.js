const express = require('express');
const { db } = require('../../db');
const { authenticate, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.get('/maintenance/me', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
    const requests = await db.collection('maintenance_requests').find({ tenant_id: tenant.tenant_id }).toArray();
    res.json(requests);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;