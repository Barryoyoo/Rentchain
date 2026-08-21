const express = require('express');
const { db } = require('../../db');
const router = express.Router();

router.get('/public/subdomain/:subdomain', async (req, res) => {
  try {
    const company = await db.collection('companies').findOne({ subdomain: req.params.subdomain.toLowerCase() });
    if (!company) return res.status(404).json({ detail: 'Subdomain not found' });
    res.json(company);
  } catch (error) { res.status(500).json({ detail: error.message }); }
});

module.exports = router;