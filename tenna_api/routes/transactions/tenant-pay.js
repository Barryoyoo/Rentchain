const express = require('express');
const axios = require('axios');
const { db } = require('../../db');
const { generateUUID, generateReceiptNumber } = require('../../utils/helpers');
const { authenticate, getTenantForUser } = require('../../middleware/auth');
const { mpesaBreaker } = require('../../utils/circuitBreaker');
const router = express.Router();

// Environment & Base URL configuration (Sandbox vs Production)
const MPESA_ENV = (process.env.MPESA_ENV || (process.env.NODE_ENV === 'production' ? 'production' : 'sandbox')).toLowerCase();
const MPESA_BASE_URL = MPESA_ENV === 'production'
  ? 'https://api.safaricom.co.ke'
  : 'https://sandbox.safaricom.co.ke';

/**
 * Normalizes any Kenyan phone number to 12-digit standard format (254XXXXXXXXX)
 * Examples:
 *   "0712345678"   -> "254712345678"
 *   "0110123456"   -> "254110123456"
 *   "+254712345678"-> "254712345678"
 *   "712345678"    -> "254712345678"
 */
function formatMpesaPhone(input) {
  let clean = String(input || '').replace(/\s+/g, '').replace(/[^0-9]/g, '');
  if (clean.startsWith('0')) {
    clean = '254' + clean.slice(1);
  } else if (clean.startsWith('254')) {
    // already starts with 254
  } else if (clean.length === 9 && (clean.startsWith('7') || clean.startsWith('1'))) {
    clean = '254' + clean;
  }
  return clean;
}

function isValidMpesaPhone(phone) {
  return /^254[17]\d{8}$/.test(phone);
}

const getMpesaToken = async () => {
  return await mpesaBreaker.execute(async () => {
    const consumerKey = process.env.MPESA_CONSUMER_KEY || 'sandbox_key';
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET || 'sandbox_secret';
    const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
    const res = await axios.get(`${MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: { Authorization: `Basic ${auth}` },
      timeout: 10000
    });
    return res.data.access_token;
  });
};

const initiateSTKPush = async (phone, amount, reference) => {
  return await mpesaBreaker.execute(async () => {
    const token = await getMpesaToken();
    const shortcode = process.env.MPESA_SHORTCODE || '174379';
    const passkey = process.env.MPESA_PASSKEY || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919';
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

    // Secure callback URL with verification token query param
    let callbackUrl = process.env.MPESA_CALLBACK_URL || 'https://api.tenna.co.ke/api/mpesa/callback';
    const callbackSecret = process.env.MPESA_CALLBACK_SECRET || passkey;
    if (!callbackUrl.includes('token=')) {
      const sep = callbackUrl.includes('?') ? '&' : '?';
      callbackUrl = `${callbackUrl}${sep}token=${encodeURIComponent(callbackSecret)}`;
    }

    const transactionType = process.env.MPESA_TRANSACTION_TYPE || 'CustomerPayBillOnline';

    const res = await axios.post(`${MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`, {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: transactionType,
      Amount: Math.round(amount),
      PartyA: phone,
      PartyB: shortcode,
      PhoneNumber: phone,
      CallBackURL: callbackUrl,
      AccountReference: reference.slice(0, 12),
      TransactionDesc: "Rent Payment"
    }, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 10000
    });
    return res.data;
  });
};

router.post('/tenants/me/pay', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) return res.status(404).json({ detail: 'Tenant record not found' });

    const { amount, phone } = req.body;
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({ detail: 'Please specify a valid payment amount (KES)' });
    }

    const cleanPhone = formatMpesaPhone(phone || tenant.phone_number || tenant.phone);
    if (!isValidMpesaPhone(cleanPhone)) {
      return res.status(400).json({
        detail: 'Invalid Kenyan phone number. Please enter a valid Safaricom/M-Pesa number (e.g. 0712345678 or 0110123456).',
        code: 'INVALID_PHONE_NUMBER'
      });
    }

    const checkout = await initiateSTKPush(cleanPhone, amount, tenant.tenant_id);

    const txn = {
      transaction_id: generateUUID('txn'),
      company_id: tenant.company_id,
      property_id: tenant.property_id,
      tenant_id: tenant.tenant_id,
      amount: parseFloat(amount),
      phone_number: cleanPhone,
      payment_method: 'mpesa',
      transaction_type: 'rent',
      status: 'pending',
      mpesa_checkout_id: checkout.CheckoutRequestID,
      receipt_number: generateReceiptNumber(),
      created_at: new Date()
    };
    await db.collection('transactions').insertOne(txn);
    res.json({ message: 'STK Push initiated. Please enter your M-Pesa PIN on your phone.', checkoutID: checkout.CheckoutRequestID });
  } catch (err) {
    if (mpesaBreaker.state === 'OPEN' || (err.message && err.message.includes('timed out'))) {
      return res.status(503).json({
        detail: 'M-Pesa payment gateway is temporarily experiencing delays. Please retry in a few moments.',
        code: 'GATEWAY_DEGRADED'
      });
    }
    const errMsg = err.response?.data?.errorMessage || err.message || 'Payment initiation failed';
    res.status(500).json({ detail: errMsg });
  }
});

module.exports = router;