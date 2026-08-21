const express = require('express');
const { db } = require('../../db');
const { generateUUID } = require('../../utils/helpers');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.post('/communities', requireRole(['agent', 'admin']), async (req, res) => {
  const { property_id, title, description, category } = req.body;
  const propQuery = { property_id };
  if (req.user.role !== 'superadmin') propQuery.company_id = req.user.company_id;
  const p = await db.collection('properties').findOne(propQuery);
  if (!p) return res.status(404).json({ detail: 'Property not found' });

  const commId = generateUUID('comm');
  const doc = {
    announcement_id: commId, company_id: req.user.company_id, property_id,
    title, description, category, created_at: new Date(), updated_at: new Date()
  };
  await db.collection('community_announcements').insertOne(doc);
  const { _id, ...ret } = doc; res.json(ret);
});

module.exports = router;