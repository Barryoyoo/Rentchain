const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const { sendNotificationEmail } = require('../../utils/helpers');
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

    const prop = await db.collection('properties').findOne({ property_id: v.property_id });
    const submitter = await db.collection('users').findOne({ user_id: v.submitted_by || prop?.owner_id });
    if (submitter?.email) {
      sendNotificationEmail({
        to: submitter.email,
        subject: `Property Verification Rejected: ${prop?.title || 'Listing'}`,
        badge: 'Verification Rejected',
        title: 'Action Required on Property Listing',
        message: `Your property <strong>${prop?.title || 'listing'}</strong> was not approved during verification. Please review your listing details and resubmit.`,
        ctaText: 'View Verifications',
        ctaPath: '/dashboard/verifications'
      }).catch(() => {});
    }

    res.json({ message: 'Rejected' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;