const express = require('express');
const { sendSMS } = require('../../utils/helpers');
const router = express.Router();

router.post('/public/test-sms', async (req, res) => {
  const { phone, message } = req.body;
  try {
    await sendSMS(phone, message || 'RentChain Test');
    res.json({ message: 'SMS executed' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;