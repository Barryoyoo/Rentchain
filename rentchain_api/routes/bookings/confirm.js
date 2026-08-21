const express = require('express');
const { db } = require('../../db');
const { requireRole, logAudit } = require('../../middleware/auth');
const { logger } = require('../../utils/helpers');

const router = express.Router();

router.put('/bookings/:id/confirm', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = { booking_id: String(req.params.id) };
    if (req.user.role !== 'superadmin') {
      query.company_id = req.user.company_id;
    }

    const booking = await db.collection('bookings').findOne(query);
    if (!booking) return res.status(404).json({ detail: 'Booking request not found' });
    if (booking.status !== 'pending_agreement') {
      return res.status(400).json({ detail: 'Only bookings in pending agreement status can be confirmed' });
    }

    // Check one final time for date overlaps before confirming
    const overlapping = await db.collection('bookings').findOne({
      property_id: booking.property_id,
      room_number: booking.room_number,
      status: 'confirmed',
      check_in_date: { $lt: booking.check_out_date },
      check_out_date: { $gt: booking.check_in_date }
    });

    if (overlapping) {
      return res.status(400).json({ detail: 'The dates are no longer available for this room' });
    }

    await db.collection('bookings').updateOne(
      { booking_id: booking.booking_id },
      { $set: { status: 'confirmed', updated_at: new Date() } }
    );

    await logAudit(req.user.user_id, req.user.email, 'confirm_booking', 'booking', booking.booking_id);
    logger.info(`Booking request confirmed: ${booking.booking_id}`);

    res.json({ message: 'Booking confirmed successfully' });
  } catch (error) {
    logger.error(`Failed to confirm booking: ${error.message}`);
    res.status(500).json({ detail: error.message });
  }
});

module.exports = router;
