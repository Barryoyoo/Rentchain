const express = require('express');
const { db } = require('../../db');
const router = express.Router();

router.post('/public/inquiries', async (req, res) => {
  try {
    const { property_id, name, email, phone_number, move_in_date, message } = req.body;
    const inquiry = {
      inquiry_id: 'inq_' + Date.now(),
      property_id, name, email, phone_number,
      move_in_date: move_in_date ? new Date(move_in_date) : null,
      message, status: 'pending', created_at: new Date()
    };
    await db.collection('inquiries').insertOne(inquiry);
    res.json({ message: 'Inquiry submitted successfully', inquiry });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;