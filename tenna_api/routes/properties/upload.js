const express = require('express');
const { authenticate } = require('../../middleware/auth');
const upload = require('../../middleware/upload');
const router = express.Router();

router.post('/upload', authenticate, (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (err) return res.status(400).json({ detail: err.message });
    next();
  });
}, async (req, res) => {
  try {
    const files = req.files || (req.file ? [req.file] : []);
    const urls = files.map(f => `/uploads/${f.filename}`);
    res.json({ urls, url: urls[0] || null });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;