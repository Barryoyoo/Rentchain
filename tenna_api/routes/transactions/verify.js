const express = require('express');
const { db } = require('../../db');
const { requireRole, getAgentPropertyIds } = require('../../middleware/auth');
const router = express.Router();

router.put('/transactions/:id/verify', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = { transaction_id: req.params.id };
    if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
    const txn = await db.collection('transactions').findOne(query);
    if (!txn) return res.status(404).json({ detail: 'Transaction not found' });

    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req) || [];
      if (!agentPropIds.includes(txn.property_id)) return res.status(403).json({ detail: 'Unauthorized' });
    }

    // Atomic state update: only update if NOT already completed
    const updateResult = await db.collection('transactions').updateOne(
      { transaction_id: req.params.id, status: { $ne: 'completed' } },
      { $set: { status: 'completed', verified_by: req.user.user_id, verified_at: new Date() } }
    );

    // If matchedCount is 0, check if already verified to return an idempotent response
    if (updateResult.matchedCount === 0) {
      const existingCompleted = await db.collection('transactions').findOne({ transaction_id: req.params.id, status: 'completed' });
      if (existingCompleted) {
        return res.json({ message: 'Transaction already verified and completed', already_verified: true });
      }
    }

    // Safely update tenant history with subdocument idempotency check
    const t = await db.collection('tenants').findOne({ tenant_id: txn.tenant_id });
    if (t) {
      await db.collection('tenants').updateOne(
        {
          tenant_id: txn.tenant_id,
          'payment_history.transaction_id': { $ne: txn.transaction_id }
        },
        {
          $push: {
            payment_history: {
              transaction_id: txn.transaction_id,
              amount: txn.amount,
              type: txn.transaction_type,
              date: new Date().toISOString(),
              on_time: true,
              breakdown: txn.breakdown || []
            }
          },
          $inc: { screening_score: 2 }
        }
      );

      const phone = t.phone_number || t.phone;
      if (phone) {
        try {
          const { workQueue } = require('../../utils/queue');
          workQueue.enqueueSMS(phone, `Tenna: Your payment of KES ${Number(txn.amount).toLocaleString()} has been verified. Receipt: ${txn.receipt_number}. Thank you!`);
        } catch {}
      }
    }
    res.json({ message: 'Transaction verified and completed' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;