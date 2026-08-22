const express = require('express');
const { db } = require('../../db');
const { requireRole, logAudit } = require('../../middleware/auth');
const { logger, sendBookingConfirmationEmail, generateUUID } = require('../../utils/helpers');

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
      booking_id: { $ne: booking.booking_id },
      property_id: booking.property_id,
      room_number: booking.room_number,
      status: 'confirmed',
      check_in_date: { $lt: booking.check_out_date },
      check_out_date: { $gt: booking.check_in_date }
    });

    if (overlapping) {
      return res.status(400).json({ detail: 'The dates are no longer available for this room' });
    }

    // Update status to confirmed
    await db.collection('bookings').updateOne(
      { booking_id: booking.booking_id },
      { 
        $set: { 
          status: 'confirmed', 
          confirmed_by: req.user.user_id,
          confirmed_at: new Date(),
          updated_at: new Date() 
        } 
      }
    );

    // Fetch property details for the confirmation notification
    const property = await db.collection('properties').findOne({ property_id: booking.property_id });

    // Send rich email confirmation to the guest
    if (booking.guest_email) {
      try {
        await sendBookingConfirmationEmail({
          booking,
          property,
          manager: req.user
        });
      } catch (emailErr) {
        logger.error(`Error sending booking confirmation email: ${emailErr.message}`);
      }
    }

    // Check if guest has a user account in the system to deliver an in-app notification
    if (booking.guest_email) {
      try {
        const guestUser = await db.collection('users').findOne({ email: booking.guest_email });
        if (guestUser) {
          await db.collection('notifications').insertOne({
            notification_id: generateUUID('notif'),
            user_id: guestUser.user_id,
            company_id: booking.company_id,
            title: 'Booking Confirmed!',
            message: `Your booking for ${property?.title || 'property'} (Unit ${booking.room_number}) has been approved and confirmed.`,
            type: 'booking_confirmed',
            read: false,
            created_at: new Date()
          });
        }
      } catch (notifErr) {
        logger.error(`Failed to create in-app notification for booking: ${notifErr.message}`);
      }
    }

    await logAudit(req.user.user_id, req.user.email, 'confirm_booking', 'booking', booking.booking_id);
    logger.info(`Booking request confirmed and email notification dispatched: ${booking.booking_id}`);

    res.json({ message: 'Booking confirmed successfully and confirmation email sent to guest.' });
  } catch (error) {
    logger.error(`Failed to confirm booking: ${error.message}`);
    res.status(500).json({ detail: error.message });
  }
});

module.exports = router;
