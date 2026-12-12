const express = require('express');
const { db } = require('../../db');
const { authenticate, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.get('/transactions/me', authenticate, async (req, res) => {
  try {
    const tenant = await getTenantForUser(req.user);
    if (!tenant) {
      // If user is an admin, landlord, or tenant without active lease yet, return user's direct transactions
      const userTxns = await db.collection('transactions').find({
        $or: [
          { user_id: req.user.user_id },
          { user_id: req.user.id },
          { email: req.user.email },
          { phone: req.user.phone }
        ]
      }).sort({ created_at: -1 }).toArray();

      return res.json(userTxns || []);
    }
    const txns = await db.collection('transactions').find({ tenant_id: tenant.tenant_id }).sort({ created_at: -1 }).toArray();
    res.json(txns);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;