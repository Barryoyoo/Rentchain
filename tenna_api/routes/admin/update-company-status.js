const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.put('/superadmin/companies/:id/status', requireRole(['superadmin']), async (req, res) => {
  const { status, tier } = req.body;
  if (status && !['active', 'pending', 'frozen', 'deleted'].includes(status)) {
    return res.status(400).json({ detail: 'Invalid status' });
  }
  if (tier && !['landlord', 'basic_agency', 'enterprise_agency', 'agency'].includes(tier)) {
    return res.status(400).json({ detail: 'Invalid tier' });
  }

  const updateFields = { updated_at: new Date() };
  if (status) updateFields.status = status;
  if (tier) updateFields.tier = tier;

  await db.collection('companies').updateOne({ company_id: req.params.id }, { $set: updateFields });

  if (status === 'active') {
    await db.collection('users').updateMany(
      { company_id: req.params.id, role: 'admin' },
      { $set: { status: 'active', updated_at: new Date() } }
    );
  }
  res.json({ message: 'Company settings updated successfully' });
});

module.exports = router;