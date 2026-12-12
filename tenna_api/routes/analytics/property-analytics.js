const express = require('express');
const { db } = require('../../db');
const { authenticate, getTenantForUser } = require('../../middleware/auth');
const router = express.Router();

router.get('/analytics/properties/:id', authenticate, async (req, res) => {
  const query = { property_id: req.params.id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const p = await db.collection('properties').findOne(query);
  if (!p) return res.status(404).json({ detail: 'Not found' });
  if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

  if (req.user.role === 'tenant') {
    const tenant = await getTenantForUser(req.user);
    if (!tenant || tenant.property_id !== p.property_id) return res.status(403).json({ detail: 'Unauthorized' });
  }

  const txns = await db.collection('transactions').find({ property_id: req.params.id, status: 'completed' }).toArray();
  const rev = txns.reduce((s, t) => s + t.amount, 0);
  const yield_ = p.price > 0 ? (rev / p.price) * 100 : 0;

  const trend = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setMonth(d.getMonth() - (5 - i));
    return { month: d.toISOString().slice(0, 7), price: p.price * 0.9 * (1 + i * 0.02) };
  });

  let dIdx = 75 + (p.property_type === 'residential' ? 10 : 0) + (p.location.toLowerCase().includes('nairobi') ? 15 : 0);
  res.json({
    analytics_id: `ana_${req.params.id}`, property_id: req.params.id, price_trend: trend,
    rental_yield: +(yield_.toFixed(2)), demand_index: Math.min(100, dIdx), region: p.location.split(',')[0],
    total_revenue: rev, transaction_count: txns.length, updated_at: new Date()
  });
});

module.exports = router;