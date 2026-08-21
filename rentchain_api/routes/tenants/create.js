const express = require('express');
const { db } = require('../../db');
const { generateUUID } = require('../../utils/helpers');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.post('/tenants', requireRole(['agent', 'admin']), async (req, res) => {
  const { property_id, room_number, name, email, phone, rent_amount, lease_start_date, lease_end_date } = req.body;
  const propQuery = { property_id };
  if (req.user.role !== 'superadmin') propQuery.company_id = req.user.company_id;
  const p = await db.collection('properties').findOne(propQuery);
  if (!p) return res.status(404).json({ detail: 'Property not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

  const room = (p.rooms || []).find(r => r.room_number.toString() === room_number.toString());
  if (!room) return res.status(404).json({ detail: 'Room not found' });
  if (room.status === 'occupied') return res.status(400).json({ detail: 'This room is already occupied' });

  const tenantId = generateUUID('tnt');
  const tenantDoc = {
    tenant_id: tenantId, company_id: req.user.company_id, property_id,
    room_number: room_number.toString(), full_name: name, name,
    email: email ? email.toLowerCase() : null, phone_number: phone, phone,
    rent_amount: parseFloat(rent_amount),
    lease_start_date: lease_start_date ? new Date(lease_start_date) : null,
    lease_end_date: lease_end_date ? new Date(lease_end_date) : null,
    status: 'pending_registration', screening_score: 75, payment_history: [], created_at: new Date()
  };
  await db.collection('tenants').insertOne(tenantDoc);

  await db.collection('properties').updateOne(
    { property_id, "rooms.room_number": room_number.toString() },
    { $set: { "rooms.$.status": 'pending_registration', "rooms.$.tenant_id": tenantId, updated_at: new Date() } }
  );
  const { _id, ...ret } = tenantDoc; res.json(ret);
});

module.exports = router;