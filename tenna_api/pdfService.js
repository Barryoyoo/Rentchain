const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');

const formatMoney = (value) => Number(value || 0).toLocaleString('en-KE');

const formatItemAmount = (item, currency) => {
  if (item.format === 'text') {
    return String(item.amount ?? '');
  }
  return `${currency} ${formatMoney(item.amount)}`;
};

/**
 * Generates an official receipt PDF buffer with branded logo header and watermark
 */
exports.generateReceiptBuffer = async ({
  type = 'OFFICIAL RECEIPT',
  receiptNumber,
  date,
  billedTo,
  billedBy = 'Tenna Kenya',
  amount,
  currency = 'KES',
  items = [],
  status = 'PAID',
  paymentMethod = 'M-Pesa',
}) => {
  const totalAmount = Number(amount || 0);
  const safeReceipt = receiptNumber || `TN-${Date.now()}`;
  const normalizedItems = (items.length > 0 ? items : [{ description: type, amount: totalAmount }]).map((item) => ({
    description: String(item.description || 'Item'),
    amount: item.amount ?? 0,
    format: item.format,
  }));

  const logoBannerPath = path.join(__dirname, 'assets', 'logo-banner.png');
  const logoEmblemPath = path.join(__dirname, 'assets', 'logo.png');

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // 1. Watermark on background
    const watermarkPath = fs.existsSync(logoEmblemPath) ? logoEmblemPath : (fs.existsSync(logoBannerPath) ? logoBannerPath : null);
    if (watermarkPath) {
      doc.save();
      doc.opacity(0.15);
      doc.image(watermarkPath, (doc.page.width - 320) / 2, (doc.page.height - 320) / 2, { width: 320 });
      doc.restore();
    }

    // 2. Branding Header
    doc.rect(0, 0, doc.page.width, 130).fill('#141A17');

    if (fs.existsSync(logoBannerPath)) {
      doc.image(logoBannerPath, 50, 40, { width: 170 });
    } else {
      doc.fillColor('#A3C9B6')
        .fontSize(24)
        .font('Helvetica-Bold')
        .text('Tenna', 50, 45);
      doc.fillColor('#8C9B93')
        .fontSize(9)
        .font('Helvetica')
        .text('KENYA VERIFIED REAL ESTATE', 50, 75);
    }

    doc.fillColor('#F0F5F2')
      .fontSize(18)
      .font('Helvetica-Bold')
      .text(String(type).toUpperCase(), 300, 45, { align: 'right', width: 250 });

    doc.fillColor('#A3C9B6')
      .fontSize(10)
      .font('Helvetica')
      .text(`STATUS: ${String(status).toUpperCase()}`, 300, 72, { align: 'right', width: 250 });

    // 3. Info Grid
    doc.fillColor('#121614');
    doc.strokeColor('#E2E8E4')
      .lineWidth(1)
      .moveTo(50, 155)
      .lineTo(550, 155)
      .stroke();

    doc.fontSize(8).font('Helvetica-Bold').fillColor('#637069').text('ISSUED BY:', 50, 175);
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#121614').text(String(billedBy || 'Tenna Kenya'), 50, 190);

    doc.fontSize(8).font('Helvetica-Bold').fillColor('#637069').text('BILL TO:', 50, 225);
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#121614').text(String(billedTo || 'Valued Customer'), 50, 240);

    doc.fontSize(8).font('Helvetica-Bold').fillColor('#637069').text('RECEIPT NO:', 350, 175, { align: 'right', width: 200 });
    doc.fontSize(11).font('Helvetica').fillColor('#121614').text(safeReceipt, 350, 190, { align: 'right', width: 200 });

    doc.fontSize(8).font('Helvetica-Bold').fillColor('#637069').text('DATE:', 350, 210, { align: 'right', width: 200 });
    doc.fontSize(11).font('Helvetica').fillColor('#121614').text(String(date || new Date().toLocaleDateString('en-KE')), 350, 225, { align: 'right', width: 200 });

    doc.fontSize(8).font('Helvetica-Bold').fillColor('#637069').text('PAYMENT METHOD:', 350, 245, { align: 'right', width: 200 });
    doc.fontSize(11).font('Helvetica').fillColor('#121614').text(String(paymentMethod || 'M-Pesa'), 350, 260, { align: 'right', width: 200 });

    // 4. Table Header
    const tableTop = 295;
    doc.rect(50, tableTop, 500, 24).fill('#1E3A2F');
    doc.fillColor('#F0F5F2').fontSize(9).font('Helvetica-Bold');
    doc.text('DESCRIPTION', 60, tableTop + 7);
    doc.text('AMOUNT', 450, tableTop + 7, { align: 'right', width: 90 });

    // Table Rows
    let currentY = tableTop + 34;
    doc.fillColor('#121614').font('Helvetica').fontSize(10);

    normalizedItems.forEach((item) => {
      doc.text(item.description.toUpperCase(), 60, currentY, { width: 360 });
      doc.text(formatItemAmount(item, currency), 450, currentY, { align: 'right', width: 90 });
      currentY += 24;

      doc.strokeColor('#EEF2EF')
        .moveTo(50, currentY - 5)
        .lineTo(550, currentY - 5)
        .stroke();
    });

    // 5. Summary & Stamp
    currentY += 10;
    doc.rect(380, currentY, 170, 35).fill('#F7F9F7');
    doc.fillColor('#1E3A2F').fontSize(13).font('Helvetica-Bold');
    doc.text(`TOTAL: ${currency} ${formatMoney(totalAmount)}`, 390, currentY + 11, { align: 'right', width: 150 });

    if (status === 'PAID') {
      doc.circle(100, currentY + 55, 36).lineWidth(2).stroke('#1E3A2F');
      doc.fillColor('#1E3A2F').fontSize(8).font('Helvetica').text('OFFICIALLY', 65, currentY + 44, { width: 70, align: 'center' });
      doc.fontSize(11).font('Helvetica-Bold').text('VERIFIED', 65, currentY + 56, { width: 70, align: 'center' });
    }

    // 6. Footer & Legal Notice (Checklist Items 16, 18, 20)
    doc.fillColor('#8C9B93')
      .fontSize(8)
      .font('Helvetica')
      .text('Electronically verified document. Valid without physical signature under the Laws of Kenya.', 50, 715);
    doc.text('Tenna Technologies Kenya Ltd • Nairobi, Kenya • support@tenna.co.ke • +254 791 087 502', 50, 727);
    doc.text('Kenya Data Protection Act 2019 Compliant. Manage notifications or data preferences at tenna.co.ke/privacy', 50, 739);
    doc.font('Helvetica-Bold')
      .text(`Tenna Kenya • Verification Ref: ${safeReceipt}`, 50, 751);

    doc.end();
  });
};
