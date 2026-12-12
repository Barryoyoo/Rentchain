const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');

const router = express.Router();

router.get('/bookings/:id', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = { booking_id: String(req.params.id) };
    if (req.user.role !== 'superadmin') {
      query.company_id = req.user.company_id;
    }

    const booking = await db.collection('bookings').findOne(query);
    if (!booking) return res.status(404).json({ detail: 'Booking request not found' });

    const p = await db.collection('properties').findOne({ property_id: booking.property_id });
    booking.property_title = p?.title || 'Unknown Property';

    const { _id, ...ret } = booking;
    res.json(ret);
  } catch (error) {
    res.status(500).json({ detail: error.message });
  }
});

module.exports = router;
