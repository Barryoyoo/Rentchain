const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/properties', requireRole(['agent', 'admin']), async (req, res) => {
  const query = {};
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  if (req.user.role === 'agent') query.owner_id = req.user.user_id;

  // Pagination parameters
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  // Execute queries in parallel
  const [properties, total] = await Promise.all([
    db.collection('properties')
      .find(query, { projection: { _id: 0 } })
      .skip(skip)
      .limit(limit)
      .toArray(),
    db.collection('properties').countDocuments(query)
  ]);

  res.setHeader('X-Total-Count', total);

  if (req.query.paginated === 'true') {
    return res.json({
      data: properties,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  }

  res.json(properties);
});

module.exports = router;