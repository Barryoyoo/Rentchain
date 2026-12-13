const express = require('express');
const { db } = require('../../db');
const { sendEmail } = require('../../utils/helpers');
const { requireRole, logAudit } = require('../../middleware/auth');
const router = express.Router();

const applyStatusUpdate = async (req, res, status) => {
  const query = { user_id: req.params.user_id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const u = await db.collection('users').findOne(query);
  if (!u) return res.status(404).json({ detail: 'Not found' });

  if (!['active', 'pending', 'frozen', 'deleted'].includes(status)) {
    return res.status(400).json({ detail: 'Invalid status' });
  }

  await db.collection('users').updateOne({ user_id: req.params.user_id }, { $set: { status, updated_at: new Date() } });
  await logAudit(req.user.user_id, req.user.email, 'update_user_status', 'user', req.params.user_id, { status });

  if (status === 'active' && (u.role === 'agent' || u.role === 'admin')) {
    try {
      await sendEmail({ to: u.email, subject: 'Tenna Account Activated', html: `<p>Congratulations ${u.name || ''}, your account is now active.</p>` });
    } catch (e) {}
  }
  return res.json({ message: 'Updated', status });
};

router.put('/users/:user_id/status', requireRole(['admin']), async (req, res) => {
  return applyStatusUpdate(req, res, req.body.status);
});

router.put('/users/:user_id/approve', requireRole(['admin']), async (req, res) => {
  return applyStatusUpdate(req, res, 'active');
});

router.put('/users/:user_id/freeze', requireRole(['admin']), async (req, res) => {
  return applyStatusUpdate(req, res, 'frozen');
});

router.put('/users/:user_id/unfreeze', requireRole(['admin']), async (req, res) => {
  return applyStatusUpdate(req, res, 'active');
});

module.exports = router;