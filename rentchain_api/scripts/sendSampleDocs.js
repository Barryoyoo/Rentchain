require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const path = require('path');
const fs = require('fs');
const PDFDocument = require('pdfkit');
const { generateReceiptBuffer } = require('../pdfService');
const { sendEmail } = require('../utils/email');
const logger = require('../utils/logger');

const TARGET_EMAIL = 'bodoro2017@gmail.com';

const formatMoney = (value) => Number(value || 0).toLocaleString('en-KE');

/**
 * Generates a sample Residential Lease Agreement PDF with RentChain logo & watermark
 */
const generateLeaseAgreementBuffer = async () => {
  const logoBannerPath = path.join(__dirname, '..', 'assets', 'logo-banner.png');
  const logoEmblemPath = path.join(__dirname, '..', 'assets', 'logo.png');

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // 1. Watermark
    const watermarkPath = fs.existsSync(logoEmblemPath) ? logoEmblemPath : (fs.existsSync(logoBannerPath) ? logoBannerPath : null);
    if (watermarkPath) {
      doc.save();
      doc.opacity(0.15);
      doc.image(watermarkPath, (doc.page.width - 320) / 2, (doc.page.height - 320) / 2, { width: 320 });
      doc.restore();
    }

    // 2. Header
    if (fs.existsSync(logoBannerPath)) {
      doc.image(logoBannerPath, 50, 45, { width: 170 });
    } else {
      doc.fillColor('#1E3A2F').fontSize(22).font('Helvetica-Bold').text('RentChain Kenya', 50, 45);
    }

    doc.fillColor('#121614').fontSize(16).font('Helvetica-Bold').text('RESIDENTIAL LEASE AGREEMENT', 240, 45, { align: 'right', width: 310 });
    doc.fillColor('#637069').fontSize(9).font('Helvetica').text('VERIFIED TENANCY RECORD', 240, 68, { align: 'right', width: 310 });

    doc.strokeColor('#E2E8E4').lineWidth(1).moveTo(50, 95).lineTo(550, 95).stroke();

    // Document Meta
    doc.fillColor('#8C9B93').fontSize(8).font('Helvetica-Bold').text('DOCUMENT REF:', 50, 110);
    doc.fillColor('#121614').fontSize(10).font('Helvetica-Bold').text('LEASE-RC2026-8821', 50, 122);

    doc.fillColor('#8C9B93').fontSize(8).font('Helvetica-Bold').text('EXECUTION DATE:', 400, 110, { align: 'right', width: 150 });
    doc.fillColor('#121614').fontSize(10).font('Helvetica').text(new Date().toLocaleDateString('en-KE'), 400, 122, { align: 'right', width: 150 });

    // Section 1: The Parties
    doc.rect(50, 145, 500, 20).fill('#1E3A2F');
    doc.fillColor('#F0F5F2').fontSize(9).font('Helvetica-Bold').text('1. THE PARTIES', 60, 151);

    let y = 175;
    doc.fillColor('#8C9B93').fontSize(8).font('Helvetica-Bold').text('LANDLORD / PROPERTY OWNER:', 60, y);
    doc.fillColor('#121614').fontSize(10).font('Helvetica-Bold').text('Greenwood Heights Holdings Ltd', 60, y + 12);
    doc.fillColor('#637069').fontSize(9).font('Helvetica').text('Managed on RentChain Smart Real Estate OS', 60, y + 26);

    doc.fillColor('#8C9B93').fontSize(8).font('Helvetica-Bold').text('TENANT NAME:', 320, y);
    doc.fillColor('#121614').fontSize(10).font('Helvetica-Bold').text('Brian Odoro (bodoro2017@gmail.com)', 320, y + 12);
    doc.fillColor('#637069').fontSize(9).font('Helvetica').text('National ID: 34981204 | Phone: +254 712 345 678', 320, y + 26);

    // Section 2: The Premise
    y = 225;
    doc.rect(50, y, 500, 20).fill('#1E3A2F');
    doc.fillColor('#F0F5F2').fontSize(9).font('Helvetica-Bold').text('2. THE PREMISE', 60, y + 6);

    y += 30;
    doc.fillColor('#121614').fontSize(11).font('Helvetica-Bold').text('Greenwood Luxury Apartments - Unit 4B', 60, y);
    doc.fillColor('#637069').fontSize(9).font('Helvetica').text('Location: Kilimani, Ring Road, Nairobi, Kenya | Title Deed LR #209/1892', 60, y + 14);

    // Section 3: Payments & Charges
    y = 285;
    doc.rect(50, y, 500, 20).fill('#1E3A2F');
    doc.fillColor('#F0F5F2').fontSize(9).font('Helvetica-Bold').text('3. PAYMENTS & MONTHLY CHARGES', 60, y + 6);

    y += 30;
    const charges = [
      { desc: 'Monthly Base Rent', amount: 'KES 45,000' },
      { desc: 'Security Deposit (Refundable upon checkout)', amount: 'KES 45,000' },
      { desc: 'Monthly Service Charge & Security', amount: 'KES 3,500' },
      { desc: 'Garbage Collection & Water Meter', amount: 'KES 1,200' },
    ];

    charges.forEach((c) => {
      doc.fillColor('#121614').fontSize(9).font('Helvetica').text(c.desc, 60, y);
      doc.fillColor('#1E3A2F').fontSize(9).font('Helvetica-Bold').text(c.amount, 430, y, { align: 'right', width: 110 });
      y += 18;
      doc.strokeColor('#EEF2EF').moveTo(50, y - 4).lineTo(550, y - 4).stroke();
    });

    // Section 4: Specific Terms
    y += 10;
    doc.rect(50, y, 500, 20).fill('#1E3A2F');
    doc.fillColor('#F0F5F2').fontSize(9).font('Helvetica-Bold').text('4. KEY LEASE TERMS', 60, y + 6);

    y += 28;
    const terms = [
      'Rent is due on or before the 5th of each calendar month via M-Pesa automated collection.',
      'A grace period of 3 days is provided, after which late payment penalty of 5% applies.',
      'Tenant is responsible for internal routine maintenance and cleanliness of the unit.',
      'One month written notice is required prior to vacating premise.'
    ];

    terms.forEach((t, i) => {
      doc.fillColor('#1E3A2F').fontSize(9).font('Helvetica-Bold').text(`${i + 1}.`, 60, y);
      doc.fillColor('#4A5750').fontSize(9).font('Helvetica').text(t, 75, y, { width: 465 });
      y += 22;
    });

    // Official Verified Stamp & Signatures
    y += 15;
    doc.circle(120, y + 35, 34).lineWidth(2).stroke('#1E3A2F');
    doc.fillColor('#1E3A2F').fontSize(8).font('Helvetica').text('OFFICIALLY', 90, y + 26, { width: 60, align: 'center' });
    doc.fontSize(10).font('Helvetica-Bold').text('VERIFIED', 90, y + 36, { width: 60, align: 'center' });

    doc.strokeColor('#121614').lineWidth(1).moveTo(320, y + 50).lineTo(530, y + 50).stroke();
    doc.fillColor('#8C9B93').fontSize(8).font('Helvetica-Bold').text('DIGITALLY SIGNED & EXECUTED', 320, y + 55, { align: 'center', width: 210 });

    // Footer
    doc.fillColor('#8C9B93')
      .fontSize(8)
      .font('Helvetica')
      .text('Electronically verified real estate lease document. Generated on RentChain Smart Real Estate OS.', 50, 740, { align: 'center', width: 500 });

    doc.end();
  });
};

async function main() {
  console.log(`Generating sample documents for ${TARGET_EMAIL}...`);

  // 1. Rent Payment Receipt
  const rentReceiptBuffer = await generateReceiptBuffer({
    type: 'RENT PAYMENT RECEIPT',
    receiptNumber: 'RC-RENT-2026-0042',
    date: new Date().toLocaleDateString('en-KE'),
    billedTo: 'Brian Odoro (Tenant)',
    billedBy: 'RentChain Kenya / Greenwood Heights',
    amount: 49700,
    currency: 'KES',
    paymentMethod: 'M-Pesa Express (Paybill 400200)',
    status: 'PAID',
    items: [
      { description: 'Monthly Base Rent (Unit 4B - Kilimani)', amount: 45000 },
      { description: 'Service Charge & Compound Security', amount: 3500 },
      { description: 'Water & Refuse Collection', amount: 1200 }
    ]
  });

  // 2. Platform Subscription Invoice
  const invoiceBuffer = await generateReceiptBuffer({
    type: 'TAX INVOICE',
    receiptNumber: 'RC-INV-2026-9011',
    date: new Date().toLocaleDateString('en-KE'),
    billedTo: 'Prime Haven Real Estate Agency',
    billedBy: 'RentChain Kenya Systems Ltd',
    amount: 15000,
    currency: 'KES',
    paymentMethod: 'M-Pesa B2B / Bank Transfer',
    status: 'PAID',
    items: [
      { description: 'RentChain Professional Agency OS Subscription (Quarterly)', amount: 12500 },
      { description: '360° Virtual Walkthrough Hosting & Analytics Addon', amount: 2500 }
    ]
  });

  // 3. Residential Lease Agreement
  const leaseBuffer = await generateLeaseAgreementBuffer();

  console.log('Documents generated. Dispatching email...');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f7; color: #121614; margin: 0; padding: 24px; }
        .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 18px; overflow: hidden; border: 1px solid #e2e8e4; box-shadow: 0 4px 15px rgba(0,0,0,0.04); }
        .header { background: #141A17; padding: 32px 24px; text-align: center; }
        .header h1 { margin: 0; color: #F0F5F2; font-size: 22px; font-weight: 800; }
        .header p { margin: 4px 0 0 0; color: #A3C9B6; font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; }
        .content { padding: 30px 24px; }
        .badge { display: inline-block; background: #EAF3EE; color: #1E3A2F; font-weight: 700; font-size: 12px; padding: 6px 14px; border-radius: 8px; border: 1px solid #D0DDD5; margin-bottom: 18px; }
        .doc-item { background: #F7F9F7; border: 1px solid #e2e8e4; border-radius: 12px; padding: 14px 16px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; }
        .doc-title { font-weight: 700; font-size: 13px; color: #121614; }
        .doc-desc { font-size: 11px; color: #637069; margin-top: 2px; }
        .footer { text-align: center; padding: 20px; color: #8C9B93; font-size: 11px; border-top: 1px solid #e2e8e4; background: #fafafa; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>RentChain Kenya</h1>
          <p>Official System Documents Sample</p>
        </div>
        <div class="content">
          <span class="badge">✓ System Generated Samples</span>
          <h2 style="margin-top: 0; font-size: 18px; color: #121614;">Hello Brian,</h2>
          <p style="font-size: 14px; line-height: 1.6; color: #4A5750;">
            Attached below are the official sample documents generated by <strong>RentChain Kenya</strong>, showcasing our full brand banner header and embedded <strong>ownership security watermark</strong>:
          </p>

          <div style="margin: 20px 0;">
            <div class="doc-item">
              <div>
                <div class="doc-title">1. Official Rent Payment Receipt (PDF)</div>
                <div class="doc-desc">Branded receipt with M-Pesa transaction ref and ownership watermark</div>
              </div>
            </div>

            <div class="doc-item">
              <div>
                <div class="doc-title">2. Residential Lease Agreement (PDF)</div>
                <div class="doc-desc">Full tenancy agreement with terms, verified stamp and ownership watermark</div>
              </div>
            </div>

            <div class="doc-item">
              <div>
                <div class="doc-title">3. Platform Tax Invoice (PDF)</div>
                <div class="doc-desc">Superadmin / Agency quarterly subscription invoice with watermark</div>
              </div>
            </div>
          </div>

          <p style="font-size: 12px; color: #637069; line-height: 1.5; margin-top: 24px;">
            All documents are automatically watermarked to safeguard authenticity and establish verifiable digital ownership.
          </p>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} RentChain Kenya. Verified Real Estate Platform.
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail({
    to: TARGET_EMAIL,
    subject: 'RentChain Kenya - Sample Official Documents & Watermarked Leases',
    html: htmlContent,
    attachments: [
      {
        filename: 'Sample_Rent_Payment_Receipt.pdf',
        content: rentReceiptBuffer
      },
      {
        filename: 'Sample_Residential_Lease_Agreement.pdf',
        content: leaseBuffer
      },
      {
        filename: 'Sample_Tax_Invoice.pdf',
        content: invoiceBuffer
      }
    ]
  });

  console.log(`SUCCESS: Sample documents sent to ${TARGET_EMAIL}`);
}

main().catch(err => {
  console.error('Failed to send documents:', err);
  process.exit(1);
});
