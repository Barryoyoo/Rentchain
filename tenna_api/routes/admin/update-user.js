const express = require('express');
const { db } = require('../../db');
const { hashPassword } = require('../../utils/helpers');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.put('/users/:user_id', requireRole(['admin']), async (req, res) => {
  const query = { user_id: req.params.user_id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const u = await db.collection('users').findOne(query);
  if (!u) return res.status(404).json({ detail: 'Not found' });

  const updateData = { ...req.body };
  delete updateData.user_id; delete updateData.email; delete updateData.role; delete updateData.company_id;
  if (updateData.password) {
    updateData.password_hash = await hashPassword(updateData.password);
    delete updateData.password;
  }
  updateData.updated_at = new Date();

  await db.collection('users').updateOne({ user_id: req.params.user_id }, { $set: updateData });
  res.json({ message: 'Updated' });
});

module.exports = router;