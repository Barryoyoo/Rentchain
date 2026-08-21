const express = require('express');
const { db } = require('../../db');
const { requireRole, logAudit } = require('../../middleware/auth');
const router = express.Router();

router.put('/settings/agency', requireRole(['admin', 'superadmin']), async (req, res) => {
  try {
    const companyId = req.user.role === 'superadmin' ? req.body.company_id : req.user.company_id;
    if (!companyId) return res.status(400).json({ detail: 'Company ID required' });

    const updateData = { ...req.body, updated_at: new Date() };
    delete updateData.company_id; delete updateData.subdomain;

    await db.collection('companies').updateOne({ company_id: companyId }, { $set: updateData });
    await logAudit(req.user.user_id, req.user.email, 'update_agency_settings', 'company', companyId);
    res.json({ message: 'Agency settings updated' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;