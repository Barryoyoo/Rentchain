const express = require('express');
const { db } = require('../../db');
const { cache } = require('../../utils/cache');
const router = express.Router();

router.get('/public/properties/:id', async (req, res) => {
  try {
    const sub = (req.headers['x-subdomain'] || 'default').toLowerCase();
    const cacheKey = `public_prop:single:${req.params.id}:${sub}`;

    try {
      const cached = await cache.get(cacheKey);
      if (cached) {
        res.setHeader('X-Cache', 'HIT');
        return res.json(cached);
      }
    } catch {}

    res.setHeader('X-Cache', 'MISS');

    const filter = { property_id: req.params.id };
    if (req.headers['x-subdomain'] && req.headers['x-subdomain'].toLowerCase() !== 'www') {
      const company = await db.collection('companies').findOne({ subdomain: req.headers['x-subdomain'].toLowerCase() });
      if (company) filter.company_id = company.company_id;
    }

    const p = await db.collection('properties').findOne(filter);
    if (!p) return res.status(404).json({ detail: 'Property not found' });

    const vacantCount = (p.rooms || []).filter(r => r.status === 'vacant').length;
    const payload = { ...p, vacant_rooms: vacantCount, available: vacantCount > 0 };

    cache.set(cacheKey, payload, 180).catch(() => {});

    res.json(payload);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;