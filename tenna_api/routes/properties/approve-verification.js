const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const { generateBlockchainHash, updatePropertyStatus } = require('../../utils/helpers');
const router = express.Router();

router.put('/verifications/:id/approve', requireRole(['superadmin']), async (req, res) => {
  try {
    const v = await db.collection('verifications').findOne({ verification_id: req.params.id });
    if (!v) return res.status(404).json({ detail: 'Verification request not found' });

    const now = new Date();
    const blockchainHash = v.blockchain_hash || generateBlockchainHash();

    await db.collection('verifications').updateOne(
      { verification_id: req.params.id },
      { $set: { verification_status: 'verified', blockchain_hash: blockchainHash, verified_at: now, updated_at: now } }
    );
    await db.collection('properties').updateOne(
      { property_id: v.property_id },
      { $set: { verification_status: 'verified', status: 'available', updated_at: now } }
    );
    await updatePropertyStatus(v.property_id);
    try {
      const { cache } = require('../../utils/cache');
      cache.invalidatePrefix('public_prop:').catch(() => {});
    } catch {}
    res.json({ message: 'Approved', blockchain_hash: blockchainHash });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;