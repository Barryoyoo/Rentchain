const express = require('express');
const { db } = require('../../db');
const router = express.Router();

const findCompany = async (identifier) => {
  if (!identifier) return null;
  const cleanId = String(identifier).trim().toLowerCase();
  const normalized = cleanId.replace(/[-_]/g, ' ');

  return await db.collection('companies').findOne({
    $or: [
      { subdomain: cleanId },
      { subdomain: cleanId.replace(/\s+/g, '-') },
      { slug: cleanId },
      { company_name: new RegExp(`^${cleanId}$`, 'i') },
      { company_name: new RegExp(`^${normalized}$`, 'i') }
    ]
  });
};

router.get('/public/subdomain/:subdomain', async (req, res) => {
  try {
    const company = await findCompany(req.params.subdomain);
    if (!company) return res.status(404).json({ detail: 'Company / domain not found' });
    res.json(company);
  } catch (error) {
    res.status(500).json({ detail: error.message });
  }
});

router.get('/public/company/:identifier', async (req, res) => {
  try {
    const company = await findCompany(req.params.identifier);
    if (!company) return res.status(404).json({ detail: 'Company not found' });
    res.json(company);
  } catch (error) {
    res.status(500).json({ detail: error.message });
  }
});

module.exports = router;