const express = require('express');
const { db } = require('../../db');
const { requireRole, logAudit } = require('../../middleware/auth');
const { logger } = require('../../utils/helpers');

const router = express.Router();

router.put('/bookings/:id/cancel', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = { booking_id: String(req.params.id) };
    if (req.user.role !== 'superadmin') {
      query.company_id = req.user.company_id;
    }

    const booking = await db.collection('bookings').findOne(query);
    if (!booking) return res.status(404).json({ detail: 'Booking request not found' });
    if (['cancelled', 'completed'].includes(booking.status)) {
      return res.status(400).json({ detail: `Booking is already ${booking.status}` });
    }

    await db.collection('bookings').updateOne(
      { booking_id: booking.booking_id },
      { $set: { status: 'cancelled', updated_at: new Date() } }
    );

    // Release atomic date reservation locks for other prospective guests
    await db.collection('booking_date_reservations').deleteMany({ booking_id: booking.booking_id }).catch(() => {});

    await logAudit(req.user.user_id, req.user.email, 'cancel_booking', 'booking', booking.booking_id);
    logger.info(`Booking request cancelled and dates released: ${booking.booking_id}`);

    res.json({ message: 'Booking cancelled successfully' });
  } catch (error) {
    logger.error(`Failed to cancel booking: ${error.message}`);
    res.status(500).json({ detail: error.message });
  }
});

module.exports = router;
