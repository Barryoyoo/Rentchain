const express = require('express');
const { db } = require('../../db');
const router = express.Router();

router.post('/public/subscribe', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ detail: 'Email is required' });
  try {
    await db.collection('newsletter_subscribers').updateOne(
      { email: email.toLowerCase() },
      { $set: { subscribed_at: new Date(), status: 'active', agency_context: req.headers['x-subdomain'] || null } },
      { upsert: true }
    );
    res.json({ message: 'Successfully subscribed to the Hub!' });
  } catch (err) { res.status(500).json({ detail: 'Internal error' }); }
});

module.exports = router;