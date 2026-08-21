const express = require('express');
const { db } = require('../../db');
const router = express.Router();

router.post('/mpesa/callback', async (req, res) => {
  try {
    const { Body } = req.body;
    const checkoutID = Body.stkCallback.CheckoutRequestID;
    const resultCode = Body.stkCallback.ResultCode;

    if (resultCode === 0) {
      await db.collection('transactions').updateOne({ mpesa_checkout_id: checkoutID }, { $set: { status: 'pending_verification', mpesa_receipt: 'REC' + Date.now() } });
    } else {
      await db.collection('transactions').updateOne({ mpesa_checkout_id: checkoutID }, { $set: { status: 'failed' } });
    }
    res.json({ ResultCode: 0, ResultDesc: "Success" });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;