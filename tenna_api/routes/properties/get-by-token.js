const express = require('express');
const { db } = require('../../db');
const { authenticate } = require('../../middleware/auth');
const router = express.Router();

router.get('/properties/:token', authenticate, async (req, res) => {
  const p = await db.collection('properties').findOne({ property_id: req.params.token });
  if (!p) return res.status(404).json({ detail: 'Not found' });
  const { _id, ...ret } = p; res.json(ret);
});

module.exports = router;