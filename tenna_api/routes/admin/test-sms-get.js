const express = require('express');
const africastalking = require('africastalking');
const { normalizePhone } = require('../../utils/helpers');
const router = express.Router();

router.get('/public/test-sms', async (req, res) => {
  const { phone, forceSandbox } = req.query;
  const targetPhone = phone || '+254700000000';
  try {
    const useSandbox = forceSandbox === 'true' || (process.env.AT_USERNAME || '').toLowerCase() === 'sandbox';
    const sms = africastalking({ apiKey: process.env.AT_API_KEY, username: useSandbox ? 'sandbox' : process.env.AT_USERNAME }).SMS;
    const norm = normalizePhone(targetPhone);
    const result = await sms.send({ to: [norm], message: 'Test SMS', enqueue: true });
    res.json({ success: true, result });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;