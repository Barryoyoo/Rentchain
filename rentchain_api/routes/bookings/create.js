const express = require('express');
const { db } = require('../../db');
const {
  generateUUID,
  logger
} = require('../../utils/helpers');
const { requireRole, getCurrentUser } = require('../../middleware/auth');

const router = express.Router();

// Optional authentication - sets req.user if logged in, otherwise continues as guest
const optionalAuthenticate = async (req, res, next) => {
  try {
    req.user = await getCurrentUser(req);
  } catch {
    req.user = null; // Guest user
  }
  next();
};

router.post('/bookings', optionalAuthenticate, async (req, res) => {
  try {
    const { property_id, room_number, guest_name, guest_phone, guest_email, check_in_date, check_out_date } = req.body;

    if (!property_id || !room_number || !guest_name || !guest_phone || !check_in_date || !check_out_date) {
      return res.status(400).json({ detail: 'Property ID, Room Number, Guest Name, Guest Phone, Check-in and Check-out dates are required' });
    }

    const checkIn = new Date(check_in_date);
    const checkOut = new Date(check_out_date);

    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime()) || checkIn >= checkOut) {
      return res.status(400).json({ detail: 'Invalid check-in or check-out dates' });
    }

    const propIdStr = String(property_id);
    const roomNumStr = String(room_number);

    const propQuery = { property_id: propIdStr };
    if (req.user && req.user.role !== 'superadmin') {
      propQuery.company_id = req.user.company_id;
    }
    const p = await db.collection('properties').findOne(propQuery);
    if (!p) return res.status(404).json({ detail: 'Property not found' });

    const room = (p.rooms || []).find(r => String(r.room_number) === roomNumStr);
    if (!room) return res.status(404).json({ detail: 'Room not found' });

    // Check for overlapping bookings
    const overlapping = await db.collection('bookings').findOne({
      property_id: propIdStr,
      room_number: roomNumStr,
      status: { $in: ['pending_agreement', 'confirmed'] },
      check_in_date: { $lt: checkOut },
      check_out_date: { $gt: checkIn }
    });

    if (overlapping) {
      return res.status(400).json({ detail: 'The requested room is already booked for these dates' });
    }

    // Price calculation
    const diffTime = Math.abs(checkOut - checkIn);
    const diffNights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const pricePerNight = parseFloat(p.price || 0);
    const totalAmount = pricePerNight * diffNights;

    const bookingId = generateUUID('bkg');
    const bookingDoc = {
      booking_id: bookingId,
      company_id: req.user ? req.user.company_id : p.company_id,
      property_id: propIdStr,
      room_number: roomNumStr,
      guest_name,
      guest_phone,
      guest_email: guest_email ? guest_email.toLowerCase() : null,
      check_in_date: checkIn,
      check_out_date: checkOut,
      nights: diffNights,
      price_per_night: pricePerNight,
      total_amount: totalAmount,
      status: 'pending_agreement',
      created_by: req.user ? req.user.user_id : 'guest',
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('bookings').insertOne(bookingDoc);
    logger.info(`Booking request registered: ${bookingId}`);

    const { _id, ...ret } = bookingDoc;
    res.json(ret);
  } catch (error) {
    logger.error(`Failed to register booking stay: ${error.message}`);
    res.status(500).json({ detail: error.message });
  }
});

module.exports = router;
