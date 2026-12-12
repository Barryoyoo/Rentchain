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

    if (req.query.status && req.query.status !== 'all') {
      query.verification_status = req.query.status;
    }

    // Backfill pending verification records for any legacy pending_review properties
    const propFilter = { status: 'pending_review' };
    if (req.user.role !== 'superadmin') propFilter.company_id = req.user.company_id;
    const pendingProps = await db.collection('properties').find(propFilter).toArray();
    for (const p of pendingProps) {
      const exists = await db.collection('verifications').findOne({ property_id: p.property_id });
      if (!exists) {
        await db.collection('verifications').insertOne({
          verification_id: `ver_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          property_id: p.property_id,
          company_id: p.company_id,
          title_deed_number: p.title_deed_number || 'Pending Submission',
          documents: [],
          verification_status: 'pending',
          submitted_by: p.owner_id || null,
          created_at: p.created_at || new Date(),
          updated_at: new Date()
        });
      }
    }

    const list = await db.collection('verifications').find(query).sort({ created_at: -1 }).toArray();
    for (const v of list) {
      const p = await db.collection('properties').findOne({ property_id: v.property_id });
      v.property_title = p?.title || 'Unknown';
      v.property_status = p?.status || 'unknown';
    }
    res.json(list);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;