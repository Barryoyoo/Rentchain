const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.delete('/properties/:id', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = { property_id: req.params.id };
    if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
    const p = await db.collection('properties').findOne(query);
    if (!p) return res.status(404).json({ detail: 'Not found' });
    if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

    await db.collection('properties').updateOne({ property_id: req.params.id }, { $set: { status: 'deleted', updated_at: new Date() } });
    try {
      const { cache } = require('../../utils/cache');
      cache.invalidatePrefix('public_prop:').catch(() => {});
    } catch {}
    res.json({ message: 'Property deleted successfully' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;