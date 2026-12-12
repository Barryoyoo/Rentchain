const express = require('express');
const { db } = require('../../db');
const { generateUUID, generateReceiptNumber } = require('../../utils/helpers');
const { authenticate, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.post('/transactions/me', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
    const { amount, phone } = req.body;

    const txn = {
      transaction_id: generateUUID('txn'),
      company_id: tenant.company_id,
      property_id: tenant.property_id,
      tenant_id: tenant.tenant_id,
      amount: parseFloat(amount),
      payment_method: 'mpesa',
      transaction_type: 'rent',
      breakdown: [{ type: 'rent', amount: parseFloat(amount) }],
      status: 'completed',
      receipt_number: generateReceiptNumber(),
      processed_by: req.user.user_id,
      phone_number: phone,
      created_at: new Date()
    };
    await db.collection('transactions').insertOne(txn);

    await db.collection('tenants').updateOne(
      { tenant_id: tenant.tenant_id },
      { $push: { payment_history: { transaction_id: txn.transaction_id, amount: parseFloat(amount), type: 'rent', date: new Date().toISOString(), on_time: true, breakdown: txn.breakdown } } }
    );
    res.json(txn);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;