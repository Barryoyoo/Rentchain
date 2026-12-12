const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/settings/agency', requireRole(['admin', 'superadmin']), async (req, res) => {
  try {
    const companyId = req.user.role === 'superadmin' ? req.query.company_id : req.user.company_id;
    if (!companyId) return res.status(400).json({ detail: 'Company ID required' });
    const company = await db.collection('companies').findOne({ company_id: companyId }, { projection: { _id: 0 } });
    if (!company) return res.status(404).json({ detail: 'Not found' });
    res.json(company);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;