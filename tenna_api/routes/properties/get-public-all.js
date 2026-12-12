const express = require('express');
const { db } = require('../../db');
const { cache } = require('../../utils/cache');
const router = express.Router();

router.get('/public/properties', async (req, res) => {
  try {
    const sub = (req.headers['x-subdomain'] || 'default').toLowerCase();
    const queryStr = Object.keys(req.query || {}).sort().map(k => `${k}=${req.query[k]}`).join('&');
    const cacheKey = `public_prop:list:${sub}:${queryStr || 'all'}`;

    try {
      const cached = await cache.get(cacheKey);
      if (cached) {
        res.setHeader('X-Cache', 'HIT');
        return res.json(cached);
      }
    } catch {}

    res.setHeader('X-Cache', 'MISS');

    const filter = {
      $or: [
        { status: 'available' },
        { status: 'active' },
        { status: { $exists: false } }
      ]
    };
    const queryParams = req.query;

    if (queryParams.type) filter.property_type = queryParams.type;
    if (queryParams.minPrice) filter.price = { $gte: parseFloat(queryParams.minPrice) };
    if (queryParams.maxPrice) {
      filter.price = filter.price || {};
      filter.price.$lte = parseFloat(queryParams.maxPrice);
    }
    if (queryParams.location) filter.location = { $regex: queryParams.location, $options: 'i' };

    const subdomainHeader = req.headers['x-subdomain'];
    if (subdomainHeader && subdomainHeader.toLowerCase() !== 'www') {
      const company = await db.collection('companies').findOne({ subdomain: subdomainHeader.toLowerCase() });
      if (company) filter.company_id = company.company_id;
    }

    // Pagination setup
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    let [properties, total] = await Promise.all([
      db.collection('properties').find(filter).skip(skip).limit(limit).toArray(),
      db.collection('properties').countDocuments(filter)
    ]);

    // Fallback: If filtered by company_id and 0 properties found, return all available public properties
    if (properties.length === 0 && filter.company_id) {
      delete filter.company_id;
      [properties, total] = await Promise.all([
        db.collection('properties').find(filter).skip(skip).limit(limit).toArray(),
        db.collection('properties').countDocuments(filter)
      ]);
    }

    const enriched = properties.map(p => {
      const vacantCount = (p.rooms || []).filter(r => r.status === 'vacant').length;
      return { ...p, vacant_rooms: vacantCount, available: vacantCount > 0 };
    });

    const responsePayload = {
      data: enriched,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };

    // Cache with 3-minute TTL (180s)
    cache.set(cacheKey, responsePayload, 180).catch(() => {});

    res.json(responsePayload);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;