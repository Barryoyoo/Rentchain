const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.put('/verifications/:id/reject', requireRole(['superadmin']), async (req, res) => {
  try {
    const v = await db.collection('verifications').findOne({ verification_id: req.params.id });
    if (!v) return res.status(404).json({ detail: 'Verification request not found' });

    await db.collection('verifications').updateOne({ verification_id: req.params.id }, { $set: { verification_status: 'rejected', updated_at: new Date() } });
    await db.collection('properties').updateOne({ property_id: v.property_id }, { $set: { verification_status: 'rejected', updated_at: new Date() } });
    try {
      const { cache } = require('../../utils/cache');
      cache.invalidatePrefix('public_prop:').catch(() => {});
    } catch {}
    res.json({ message: 'Rejected' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;