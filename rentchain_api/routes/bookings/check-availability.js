const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');

const router = express.Router();

router.get('/bookings/check-availability', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const { property_id, room_number, check_in_date, check_out_date } = req.query;

    if (!property_id || !room_number || !check_in_date || !check_out_date) {
      return res.status(400).json({ detail: 'Missing required query parameters' });
    }

    const checkIn = new Date(check_in_date);
    const checkOut = new Date(check_out_date);

    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime()) || checkIn >= checkOut) {
      return res.status(400).json({ detail: 'Invalid date parameters' });
    }

    const propIdStr = String(property_id);
    const roomNumStr = String(room_number);

    // Overlap query
    const overlapping = await db.collection('bookings').findOne({
      property_id: propIdStr,
      room_number: roomNumStr,
      status: { $in: ['pending_agreement', 'confirmed'] },
      check_in_date: { $lt: checkOut },
      check_out_date: { $gt: checkIn }
    });

    res.json({ available: !overlapping });
  } catch (error) {
    res.status(500).json({ detail: error.message });
  }
});

module.exports = router;
