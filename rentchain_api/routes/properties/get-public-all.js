const express = require('express');
const { db } = require('../../db');
const router = express.Router();

router.get('/public/properties', async (req, res) => {
  try {
    const filter = { status: 'available' };
    const queryParams = req.query;

    if (queryParams.type) filter.property_type = queryParams.type;
    if (queryParams.minPrice) filter.price = { $gte: parseFloat(queryParams.minPrice) };
    if (queryParams.maxPrice) {
      filter.price = filter.price || {};
      filter.price.$lte = parseFloat(queryParams.maxPrice);
    }
    if (queryParams.location) filter.location = { $regex: queryParams.location, $options: 'i' };

    if (req.headers['x-subdomain']) {
      const company = await db.collection('companies').findOne({ subdomain: req.headers['x-subdomain'].toLowerCase() });
      if (company) filter.company_id = company.company_id;
    }

    const properties = await db.collection('properties').find(filter).toArray();
    const enriched = properties.map(p => {
      const vacantCount = (p.rooms || []).filter(r => r.status === 'vacant').length;
      return { ...p, vacant_rooms: vacantCount, available: vacantCount > 0 };
    });
    console.log(`[Public Listings] Found ${enriched.length} total registered accounts`);
    res.json(enriched);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;