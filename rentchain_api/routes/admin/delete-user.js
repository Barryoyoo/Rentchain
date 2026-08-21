const express = require('express');
const { db } = require('../../db');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.delete('/users/:user_id', requireRole(['admin']), async (req, res) => {
  const query = { user_id: req.params.user_id };
  if (req.user.role !== 'superadmin') query.company_id = req.user.company_id;
  const u = await db.collection('users').findOne(query);
  if (!u) return res.status(404).json({ detail: 'Not found' });

  await db.collection('users').updateOne({ user_id: req.params.user_id }, { $set: { status: 'deleted', updated_at: new Date() } });
  res.json({ message: 'Deleted' });
});

module.exports = router;