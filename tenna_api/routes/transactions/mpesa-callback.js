const express = require('express');
const { db } = require('../../db');
const { logger } = require('../../utils/helpers');
const { verifyWebhookSignature } = require('../../middleware/securityHardening');
const { realtime } = require('../../utils/realtime');
const { workQueue } = require('../../utils/queue');
const router = express.Router();

router.post('/mpesa/callback', verifyWebhookSignature('MPESA_PASSKEY'), async (req, res) => {
  try {
    const { Body } = req.body || {};
    const stkCallback = Body?.stkCallback;

    if (!stkCallback) {
      return res.status(400).json({ ResultCode: 1, ResultDesc: "Missing stkCallback in payload" });
    }

    const checkoutID = stkCallback.CheckoutRequestID;
    const resultCode = stkCallback.ResultCode;
    const resultDesc = stkCallback.ResultDesc || '';

    // Find the pending transaction
    const existingTxn = await db.collection('transactions').findOne({ mpesa_checkout_id: checkoutID });
    if (!existingTxn) {
      logger.warn(`M-Pesa callback for unknown CheckoutRequestID: ${checkoutID}`);
      return res.json({ ResultCode: 0, ResultDesc: "Transaction not found but callback acknowledged" });
    }

    // Idempotency: If transaction is already completed or verified, do not alter historical records
    if (['completed', 'verified'].includes(existingTxn.status)) {
      logger.info(`M-Pesa duplicate callback received for already completed transaction: ${existingTxn.transaction_id}`);
      return res.json({ ResultCode: 0, ResultDesc: "Already processed" });
    }

    if (resultCode === 0) {
      // Extract CallbackMetadata items (Receipt Number, Amount, Phone, Date)
      const metadataItems = stkCallback.CallbackMetadata?.Item || [];
      const metaMap = {};
      metadataItems.forEach(item => {
        if (item.Name) metaMap[item.Name] = item.Value;
      });

      const mpesaReceipt = metaMap.MpesaReceiptNumber || ('REC' + Date.now());
      const paidAmount = metaMap.Amount ? parseFloat(metaMap.Amount) : existingTxn.amount;
      const mpesaPhone = metaMap.PhoneNumber ? String(metaMap.PhoneNumber) : existingTxn.phone_number;
      const mpesaDate = metaMap.TransactionDate ? String(metaMap.TransactionDate) : new Date().toISOString();

      const autoVerify = process.env.AUTO_VERIFY_MPESA === 'true';
      const targetStatus = autoVerify ? 'completed' : 'pending_verification';

      await db.collection('transactions').updateOne(
        { mpesa_checkout_id: checkoutID, status: { $ne: 'completed' } },
        {
          $set: {
            status: targetStatus,
            mpesa_receipt_number: mpesaReceipt,
            paid_amount: paidAmount,
            mpesa_phone: mpesaPhone,
            mpesa_transaction_date: mpesaDate,
            callback_received_at: new Date(),
            raw_callback_result: resultDesc,
            ...(autoVerify ? { verified_at: new Date(), verified_by: 'system_mpesa_daraja' } : {})
          }
        }
      );

      // Notify connected clients via WebSocket live
      try {
        realtime.emitPaymentReceived(existingTxn.tenant_id, {
          transaction_id: existingTxn.transaction_id,
          receipt_number: existingTxn.receipt_number || mpesaReceipt,
          mpesa_receipt: mpesaReceipt,
          amount: paidAmount,
          status: targetStatus
        });
      } catch (wsErr) {
        logger.warn(`Realtime notification failed: ${wsErr.message}`);
      }

      // If auto-verified, update tenant payment history & send SMS
      if (autoVerify) {
        const t = await db.collection('tenants').findOne({ tenant_id: existingTxn.tenant_id });
        if (t) {
          await db.collection('tenants').updateOne(
            { tenant_id: existingTxn.tenant_id, 'payment_history.transaction_id': { $ne: existingTxn.transaction_id } },
            {
              $push: {
                payment_history: {
                  transaction_id: existingTxn.transaction_id,
                  amount: paidAmount,
                  type: existingTxn.transaction_type,
                  date: new Date().toISOString(),
                  on_time: true
                }
              },
              $inc: { screening_score: 2 }
            }
          );

          const phone = t.phone_number || t.phone || mpesaPhone;
          if (phone) {
            workQueue.enqueueSMS(phone, `Tenna: Your rent payment of KES ${Number(paidAmount).toLocaleString()} via M-Pesa (${mpesaReceipt}) was received and verified. Thank you!`);
          }
        }
      }

      logger.info(`M-Pesa payment successful: ${mpesaReceipt} for txn ${existingTxn.transaction_id} (Status: ${targetStatus})`);
    } else {
      await db.collection('transactions').updateOne(
        { mpesa_checkout_id: checkoutID, status: { $ne: 'completed' } },
        {
          $set: {
            status: 'failed',
            failure_reason: resultDesc,
            failed_at: new Date()
          }
        }
      );
      logger.warn(`M-Pesa STK failed: ${resultDesc} for txn ${existingTxn.transaction_id}`);
    }

    res.json({ ResultCode: 0, ResultDesc: "Success" });
  } catch (err) {
    logger.error(`Error processing M-Pesa callback: ${err.message}`);
    res.status(500).json({ detail: err.message });
  }
});

module.exports = router;