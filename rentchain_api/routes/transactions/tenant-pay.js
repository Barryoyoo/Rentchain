const express = require('express');
const axios = require('axios');
const { db } = require('../../db');
const { generateUUID, generateReceiptNumber } = require('../../utils/helpers');
const { authenticate, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

const getMpesaToken = async () => {
  const consumerKey = process.env.MPESA_CONSUMER_KEY || 'sandbox_key';
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET || 'sandbox_secret';
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  const res = await axios.get('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', { headers: { Authorization: `Basic ${auth}` } });
  return res.data.access_token;
};

const initiateSTKPush = async (phone, amount, reference) => {
  const token = await getMpesaToken();
  const shortcode = process.env.MPESA_SHORTCODE || '174379';
  const passkey = process.env.MPESA_PASSKEY || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919';
  const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3);
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

  const res = await axios.post('https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest', {
    BusinessShortCode: shortcode, Password: password, Timestamp: timestamp, TransactionType: "CustomerPayBillOnline",
    Amount: Math.round(amount), PartyA: phone.replace('+', ''), PartyB: shortcode, PhoneNumber: phone.replace('+', ''),
    CallBackURL: process.env.MPESA_CALLBACK_URL || 'https://example.com/api/mpesa/callback', AccountReference: reference, TransactionDesc: "Rent Payment"
  }, { headers: { Authorization: `Bearer ${token}` } });
  return res.data;
};

router.post('/tenants/me/pay', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });
    const { amount, phone } = req.body;
    const checkout = await initiateSTKPush(phone, amount, tenant.tenant_id);

    const txn = {
      transaction_id: generateUUID('txn'),
      company_id: tenant.company_id,
      property_id: tenant.property_id,
      tenant_id: tenant.tenant_id,
      amount: parseFloat(amount),
      payment_method: 'mpesa',
      transaction_type: 'rent',
      status: 'pending',
      mpesa_checkout_id: checkout.CheckoutRequestID,
      receipt_number: generateReceiptNumber(),
      created_at: new Date()
    };
    await db.collection('transactions').insertOne(txn);
    res.json({ message: 'STK Push initiated', checkoutID: checkout.CheckoutRequestID });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;