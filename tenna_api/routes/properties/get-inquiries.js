const express = require('express');
const { db } = require('../../db');
const { requireRole, getAgentPropertyIds } = require('../../middleware/auth');
const router = express.Router();

router.get('/inquiries', requireRole(['agent', 'admin']), async (req, res) => {
  try {
    const query = {};
    if (req.user.role === 'agent') {
      const agentPropIds = await getAgentPropertyIds(req) || [];
      query.property_id = { $in: agentPropIds };
    } else if (req.user.role !== 'superadmin') {
      const companyProps = await db.collection('properties').find({ company_id: req.user.company_id }).toArray();
      query.property_id = { $in: companyProps.map(p => p.property_id) };
    }

    const inquiries = await db.collection('inquiries').find(query).toArray();
    for (const inq of inquiries) {
      const p = await db.collection('properties').findOne({ property_id: inq.property_id });
      inq.property_title = p?.title || 'Unknown';
    }
    res.json(inquiries);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;