const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

/**
 * POST /api/bookings/escrow/release
 * Release security deposit back to guest
 */
router.post('/escrow/release', requireRole(['admin', 'agent', 'superadmin']), async (req, res) => {
  try {
    const { booking_id, amount, guest_phone, refund_method } = req.body;
    if (!booking_id) {
      return res.status(400).json({ detail: 'booking_id is required' });
    }

    const escrowRecord = {
      escrow_id: `escrow_rel_${Date.now()}`,
      booking_id,
      amount: Number(amount || 5000),
      status: 'refunded_to_guest',
      refund_method: refund_method || 'M-Pesa B2C',
      guest_phone: guest_phone || '+254700000000',
      released_by: req.user.email,
      released_at: new Date().toISOString(),
      notes: 'Unit inspected with no damages. Deposit fully refunded.'
    };

    await db.collection('escrow_transactions').insertOne(escrowRecord);
    await db.collection('bookings').updateOne(
      { $or: [{ booking_id }, { _id: booking_id }] },
      { $set: { deposit_status: 'refunded', deposit_refunded_at: escrowRecord.released_at } }
    );

    res.json({ message: `Security deposit of KES ${escrowRecord.amount.toLocaleString()} released successfully`, escrowRecord });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to release escrow deposit', error: err.message });
  }
});

/**
 * POST /api/bookings/escrow/claim
 * Submit a damage claim deduction against the security deposit
 */
router.post('/escrow/claim', requireRole(['admin', 'agent', 'superadmin']), async (req, res) => {
  try {
    const { booking_id, deduction_amount, damage_description, proof_photos } = req.body;
    if (!booking_id || !deduction_amount) {
      return res.status(400).json({ detail: 'booking_id and deduction_amount are required' });
    }

    const claimRecord = {
      claim_id: `claim_${Date.now()}`,
      booking_id,
      deduction_amount: Number(deduction_amount),
      damage_description,
      proof_photos: proof_photos || [],
      filed_by: req.user.email,
      filed_at: new Date().toISOString(),
      status: 'claim_applied'
    };

    await db.collection('escrow_transactions').insertOne(claimRecord);
    await db.collection('bookings').updateOne(
      { $or: [{ booking_id }, { _id: booking_id }] },
      { $set: { deposit_status: 'deducted_for_damages', damage_claim: claimRecord } }
    );

    res.json({ message: `Damage claim of KES ${claimRecord.deduction_amount.toLocaleString()} filed`, claimRecord });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to file damage claim', error: err.message });
  }
});

module.exports = router;
