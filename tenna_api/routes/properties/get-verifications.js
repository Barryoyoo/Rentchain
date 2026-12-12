const express = require('express');
const { db } = require('../../db');
const { requireRole, getAgentPropertyIds } = require('../../middleware/auth');
const router = express.Router();

router.get('/verifications', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = {};
    if (req.user.role === 'superadmin') {}
    else {
      query.company_id = req.user.company_id;
      if (req.user.role === 'agent') {
        const agentPropIds = await getAgentPropertyIds(req) || [];
        query.property_id = { $in: agentPropIds };
      }
    }

    const list = await db.collection('verifications').find(query).toArray();
    for (const v of list) {
      const p = await db.collection('properties').findOne({ property_id: v.property_id });
      v.property_title = p?.title || 'Unknown';
    }
    res.json(list);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;