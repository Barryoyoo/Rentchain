const express = require('express');
const { db } = require('../../db');
const { sendSMS, sendEmail, SUPPORT_EMAIL } = require('../../utils/helpers');
const router = express.Router();

router.post('/public/inquire', async (req, res) => {
  const { name, email, phone, role, location, message } = req.body;
  try {
    if (db) {
      await db.collection('public_inquiries').insertOne({ name, email, phone, role, location, message, created_at: new Date(), status: 'new' });
    }
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try { await sendEmail({ to: SUPPORT_EMAIL, subject: `Lead: ${name}`, html: `<p>${name} wants to join.</p>` }); } catch(e){}
    }
    try {
      await sendSMS(phone, `RentChain alert: Your registry for ${name} is being processed.`);
    } catch (e) {}
    res.json({ message: 'Success' });
  } catch (err) { res.status(500).json({ detail: 'Submission failed.' }); }
});

module.exports = router;