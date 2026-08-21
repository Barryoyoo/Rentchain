const express = require('express');
const { db } = require('../../db');
const { generateReceiptNumber, sendEmail, SUPPORT_EMAIL } = require('../../utils/helpers');
const { requireRole } = require('../../middleware/auth');
const { generateReceiptBuffer } = require('../../pdfService');
const router = express.Router();

router.post('/superadmin/billing/:id/invoice', requireRole(['superadmin']), async (req, res) => {
  try {
    const company = await db.collection('companies').findOne({ company_id: req.params.id });
    if (!company) return res.status(404).json({ detail: 'Agency not found' });

    let owner = company.owner_id ? await db.collection('users').findOne({ user_id: company.owner_id }) : null;
    if (!owner) owner = await db.collection('users').findOne({ company_id: company.company_id, role: 'admin', status: 'active' });
    if (!owner) return res.status(404).json({ detail: 'No active admin found.' });

    const propCount = await db.collection('properties').countDocuments({ company_id: company.company_id });
    const due = propCount * 2000;
    const receiptNo = generateReceiptNumber();

    const pdfBuffer = await generateReceiptBuffer({
      type: 'PLATFORM SERVICE RECEIPT',
      receiptNumber: receiptNo,
      date: new Date().toLocaleDateString('en-KE'),
      billedTo: company.name,
      amount: due,
      items: [
        { description: `Platform Subscription (${propCount} properties @ KES 2,000)`, amount: due },
        { description: 'Properties Managed', amount: propCount, format: 'text' },
      ],
    });

    await sendEmail({
      to: owner.email,
      subject: `Official Receipt: RentChain Service - ${company.name}`,
      html: `<p>Receipt attached.</p>`,
      attachments: [{ filename: `Receipt_${receiptNo}.pdf`, content: pdfBuffer }]
    });
    res.json({ message: 'Receipt dispatched and emailed.' });
  } catch (err) { res.status(500).json({ detail: err.message }); }
});

module.exports = router;