const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');

const router = express.Router();

router.get('/bookings', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = {};

    if (req.user.role !== 'superadmin') {
      query.company_id = req.user.company_id;
    }

    if (req.query.property_id) query.property_id = String(req.query.property_id);
    if (req.query.status) query.status = String(req.query.status);

    const bookings = await db.collection('bookings').find(query).sort({ created_at: -1 }).toArray();

    // Enrich bookings with property title
    for (const b of bookings) {
      const p = await db.collection('properties').findOne({ property_id: b.property_id });
      b.property_title = p?.title || 'Unknown Property';
    }

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ detail: error.message });
  }
});

module.exports = router;
