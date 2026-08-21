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

    await db.collection('transactions').updateOne({ transaction_id: req.params.id }, { $set: { status: 'completed', verified_by: req.user.user_id, verified_at: new Date() } });
    const t = await db.collection('tenants').findOne({ tenant_id: txn.tenant_id });
    if (t) {
      await db.collection('tenants').updateOne(
        { tenant_id: txn.tenant_id },
        {
          $push: { payment_history: { transaction_id: txn.transaction_id, amount: txn.amount, type: txn.transaction_type, date: new Date().toISOString(), on_time: true, breakdown: txn.breakdown || [] } },
          $set: { screening_score: Math.min(100, (t.screening_score || 70) + 2) }
        }
      );
    }
    res.json({ message: 'Transaction verified and completed' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;