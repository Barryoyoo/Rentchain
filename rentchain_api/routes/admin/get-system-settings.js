const express = require('express');
const { db } = require('../../db');
const { SUPPORT_EMAIL, SUPPORT_PHONE } = require('../../utils/helpers');
const { requireRole } = require('../../middleware/auth');
const router = express.Router();

router.get('/settings/system', requireRole(['superadmin']), async (req, res) => {
  try {
    let settings = await db.collection('system_settings').findOne({}, { projection: { _id: 0 } });
    if (!settings) {
      settings = { site_name: 'RentChain', support_email: SUPPORT_EMAIL, support_phone: SUPPORT_PHONE, platform_fee: 0, sms_enabled: true, updated_at: new Date() };
      await db.collection('system_settings').insertOne(settings);
    }
    res.json(settings);
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;