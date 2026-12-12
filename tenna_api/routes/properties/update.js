const express = require('express');
const { db } = require('../../db');
const { updatePropertyStatus } = require('../../utils/helpers');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.put('/properties/:id', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = { property_id: req.params.id };
    if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
    const p = await db.collection('properties').findOne(query);
    if (!p) return res.status(404).json({ detail: 'Not found' });
    if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

    const updateData = { ...req.body, updated_at: new Date() };
    delete updateData.property_id;
    delete updateData.company_id;
    delete updateData.owner_id;

    if (updateData.price) updateData.price = parseFloat(updateData.price);

    await db.collection('properties').updateOne({ property_id: req.params.id }, { $set: updateData });
    await updatePropertyStatus(req.params.id);
    try {
      const { cache } = require('../../utils/cache');
      cache.invalidatePrefix('public_prop:').catch(() => {});
    } catch {}
    res.json({ message: 'Property updated successfully' });
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;