const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.post('/verifications', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const { property_id, documents } = req.body;
    const query = { property_id };
    if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
    const p = await db.collection('properties').findOne(query);
    if (!p) return res.status(404).json({ detail: 'Property not found' });
    if (req.user.role === 'agent' && p.owner_id !== req.user.user_id) return res.status(403).json({ detail: 'Unauthorized' });

    const verification = {
      verification_id: 'ver_' + Date.now(),
      property_id,
      company_id: req.user.company_id,
      documents: documents || [],
      verification_status: 'pending',
      submitted_by: req.user.user_id,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('verifications').insertOne(verification);
    await db.collection('properties').updateOne({ property_id }, { $set: { verification_status: 'pending' } });
    res.json(verification);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;