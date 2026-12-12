const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.put('/tenants/:id', requireRole(['agent', 'admin']), async (req, res) => {
  const query = { tenant_id: req.params.id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const t = await db.collection('tenants').findOne(query);
  if (!t) return res.status(404).json({ detail: 'Not found' });

  const updateData = { ...req.body, updated_at: new Date() };
  delete updateData.tenant_id;
  delete updateData.company_id;
  delete updateData.property_id;
  delete updateData.room_number;

  if (updateData.rent_amount) updateData.rent_amount = parseFloat(updateData.rent_amount);
  if (updateData.lease_start_date) updateData.lease_start_date = new Date(updateData.lease_start_date);
  if (updateData.lease_end_date) updateData.lease_end_date = new Date(updateData.lease_end_date);

  await db.collection('tenants').updateOne({ tenant_id: req.params.id }, { $set: updateData });
  res.json({ message: 'Updated' });
});

module.exports = router;