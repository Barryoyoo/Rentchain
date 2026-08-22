const express = require('express');
const { db } = require('../../db');
const { requireRole, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.post('/tenants/accept-agreement', requireRole(['tenant']), async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });

    await db.collection('tenants').updateOne(
      { tenant_id: tenant.tenant_id },
      { $set: { agreement_accepted: true, agreement_accepted_at: new Date() } }
    );
    
    res.json({ message: 'Agreement accepted successfully' });
  } catch (error) {
    res.status(500).json({ detail: error.message });
  }
});

module.exports = router;
