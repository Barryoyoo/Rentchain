const express = require('express');
const { db } = require('../../db');
const { SUPPORT_EMAIL } = require('../../utils/helpers');
const { workQueue } = require('../../utils/queue');
const router = express.Router();

router.post('/public/inquire', async (req, res) => {
  const { name, email, phone, role, location, message } = req.body;
  try {
    if (db) {
      await db.collection('public_inquiries').insertOne({ name, email, phone, role, location, message, created_at: new Date(), status: 'new' });
    }
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      workQueue.enqueueEmail({ to: SUPPORT_EMAIL, subject: `Lead: ${name}`, html: `<p>${name} wants to join Tenna.</p>` });
    }
    if (phone) {
      workQueue.enqueueSMS(phone, `Tenna alert: Your inquiry for ${name} is being processed. Our team will contact you shortly.`);
    }
    res.json({ message: 'Success' });
  } catch (err) { res.status(500).json({ detail: 'Submission failed.' }); }
});

module.exports = router;