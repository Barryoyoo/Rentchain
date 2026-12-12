const express = require('express');
const { db } = require('../../db');
const { generateUUID, generateReceiptNumber } = require('../../utils/helpers');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.post('/transactions', requireRole(['agent', 'admin']), async (req, res) => {
  const { property_id, tenant_id, amount, payment_method, transaction_type, breakdown } = req.body;
  const propQuery = { property_id };
  if (req.user.role !== 'superadmin') propQuery.company_id = req.user.company_id;
  const p = await db.collection('properties').findOne(propQuery);
  if (!p) return res.status(404).json({ detail: 'Property not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

  const tenantQuery = { tenant_id, property_id };
  if (req.user.role !== 'superadmin') tenantQuery.company_id = req.user.company_id;
  const t = await db.collection('tenants').findOne(tenantQuery);
  if (!t) return res.status(404).json({ detail: 'Tenant not found' });

  const txn = {
    transaction_id: generateUUID('txn'),
    company_id: req.user.company_id,
    property_id,
    tenant_id,
    amount,
    payment_method,
    transaction_type,
    breakdown: breakdown || [],
    status: 'pending',
    receipt_number: generateReceiptNumber(),
    processed_by: req.user.user_id,
    created_at: new Date()
  };
  await db.collection('transactions').insertOne(txn);
  const { _id, ...ret } = txn; res.json(ret);
});

module.exports = router;