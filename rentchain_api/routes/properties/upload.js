const express = require('express');
const { authenticate } = require('../../middleware/auth');
const upload = require('../../middleware/upload');
const router = express.Router();

router.post('/upload', authenticate, upload.array('files', 10), async (req, res) => {
  try {
    const urls = (req.files || []).map(f => `/uploads/${f.filename}`);
    res.json({ urls });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;