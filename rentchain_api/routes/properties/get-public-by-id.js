const express = require('express');
const { db } = require('../../db');
const router = express.Router();

router.get('/public/properties/:id', async (req, res) => {
  try {
    const filter = { property_id: req.params.id };
    if (req.headers['x-subdomain']) {
      const company = await db.collection('companies').findOne({ subdomain: req.headers['x-subdomain'].toLowerCase() });
      if (company) filter.company_id = company.company_id;
    }

    const p = await db.collection('properties').findOne(filter);
    if (!p) return res.status(404).json({ detail: 'Property not found' });

    const vacantCount = (p.rooms || []).filter(r => r.status === 'vacant').length;
    res.json({ ...p, vacant_rooms: vacantCount, available: vacantCount > 0 });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;