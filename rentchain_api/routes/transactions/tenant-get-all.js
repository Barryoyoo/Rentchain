const express = require('express');
const { db } = require('../../db');
const { authenticate, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.get('/transactions/me', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
    const txns = await db.collection('transactions').find({ tenant_id: tenant.tenant_id }).sort({ created_at: -1 }).toArray();
    res.json(txns);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;