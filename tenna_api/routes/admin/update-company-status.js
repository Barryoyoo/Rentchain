const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const { sendApprovalEmail, sendNotificationEmail } = require('../../utils/helpers');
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
  const company = await db.collection('companies').findOne({ company_id: req.params.id });
  const admins = await db.collection('users').find({ company_id: req.params.id, role: 'admin' }).toArray();

  if (status === 'active') {
    await db.collection('users').updateMany(
      { company_id: req.params.id, role: 'admin' },
      { $set: { status: 'active', updated_at: new Date() } }
    );
    for (const admin of admins) {
      if (admin.email) sendApprovalEmail(admin.email, admin.name || company?.name || 'Admin').catch(() => {});
    }
  } else if (status === 'frozen') {
    for (const admin of admins) {
      if (admin.email) {
        sendNotificationEmail({
          to: admin.email,
          subject: `Agency Account Suspended: ${company?.name || 'Tenna'}`,
          badge: 'Account Status Update',
          title: 'Agency Access Suspended',
          message: `Your agency <strong>${company?.name || ''}</strong> has been suspended by administration. Contact support for assistance.`
        }).catch(() => {});
      }
    }
  }
  res.json({ message: 'Company settings updated successfully' });
});

module.exports = router;