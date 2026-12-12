const express = require('express');
const { db } = require('../../db');
const { updatePropertyStatus } = require('../../utils/helpers');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.delete('/tenants/:id', requireRole(['agent', 'admin']), async (req, res) => {
  const query = { tenant_id: req.params.id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const t = await db.collection('tenants').findOne(query);
  if (!t) return res.status(404).json({ detail: 'Not found' });

  await db.collection('properties').updateOne(
    { property_id: t.property_id, "rooms.room_number": t.room_number },
    { $set: { "rooms.$.status": 'vacant', "rooms.$.tenant_id": null, updated_at: new Date() } }
  );
  await updatePropertyStatus(t.property_id);
  await db.collection('tenants').updateOne({ tenant_id: req.params.id }, { $set: { status: 'deleted', updated_at: new Date() } });
  res.json({ message: 'Tenant checkout completed' });
});

module.exports = router;