const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.put('/superadmin/billing/:id/approve-setup', requireRole(['superadmin']), async (req, res) => {
  const company = await db.collection('companies').findOne({ company_id: req.params.id });
  if (!company) return res.status(404).json({ detail: 'Agency not found' });
  await db.collection('companies').updateOne({ company_id: req.params.id }, { $set: { setup_fee_paid: true, updated_at: new Date() } });
  res.json({ message: 'Agency setup fee marked as Paid' });
});

module.exports = router;