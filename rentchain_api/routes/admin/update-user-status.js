const express = require('express');
const { db } = require('../../db');
const { sendEmail } = require('../../utils/helpers');
const { requireRole, logAudit } = require('../../middleware/auth');
const router = express.Router();

router.put('/users/:user_id/status', requireRole(['admin']), async (req, res) => {
  const query = { user_id: req.params.user_id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const u = await db.collection('users').findOne(query);
  if (!u) return res.status(404).json({ detail: 'Not found' });

  const { status } = req.body;
  if (!['active', 'pending', 'frozen', 'deleted'].includes(status)) return res.status(400).json({ detail: 'Invalid status' });

  await db.collection('users').updateOne({ user_id: req.params.user_id }, { $set: { status, updated_at: new Date() } });
  await logAudit(req.user.user_id, req.user.email, 'update_user_status', 'user', req.params.user_id, { status });

  if (status === 'active' && u.role === 'agent') {
    try {
      await sendEmail({ to: u.email, subject: 'RentChain Agent Activated', html: `<p>Congratulations ${u.name}, your account is active.</p>` });
    } catch (e) {}
  }
  res.json({ message: 'Updated' });
});

module.exports = router;