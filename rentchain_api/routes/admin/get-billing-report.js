const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/superadmin/billing', requireRole(['superadmin']), async (req, res) => {
  const companies = await db.collection('companies').find({ status: 'active' }).toArray();
  const report = [];
  for (const c of companies) {
    const propCount = await db.collection('properties').countDocuments({ company_id: c.company_id });
    report.push({
      company_id: c.company_id, name: c.name, subdomain: c.subdomain,
      property_count: propCount, monthly_due: propCount * 2000, setup_fee_paid: c.setup_fee_paid || false
    });
  }
  res.json(report);
});

module.exports = router;