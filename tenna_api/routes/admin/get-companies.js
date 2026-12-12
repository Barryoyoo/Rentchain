const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/superadmin/companies', requireRole(['superadmin']), async (req, res) => {
  const companies = await db.collection('companies').find({}, { projection: { _id: 0 } }).toArray();
  for (const c of companies) {
    c.property_count = await db.collection('properties').countDocuments({ company_id: c.company_id });
    c.tenant_count = await db.collection('tenants').countDocuments({ company_id: c.company_id });
  }
  res.json(companies);
});

module.exports = router;