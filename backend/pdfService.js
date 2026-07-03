const PDFDocument = require('pdfkit');

const formatMoney = (value) => Number(value || 0).toLocaleString('en-KE');

const formatItemAmount = (item, currency) => {
  if (item.format === 'text') {
    return String(item.amount ?? '');
  }
  return `${currency} ${formatMoney(item.amount)}`;
};

/**
 * Generates an official receipt PDF buffer
 */
exports.generateReceiptBuffer = async ({
  type = 'OFFICIAL RECEIPT',
  receiptNumber,
  date,
  billedTo,
  billedBy = 'RentChain Kenya',
  amount,
  currency = 'KES',
  items = [],
  status = 'PAID',
  paymentMethod = 'M-Pesa',
}) => {
  const totalAmount = Number(amount || 0);
  const safeReceipt = receiptNumber || `RC-${Date.now()}`;
  const normalizedItems = (items.length > 0 ? items : [{ description: type, amount: totalAmount }]).map((item) => ({
    description: String(item.description || 'Item'),
    amount: item.amount ?? 0,
    format: item.format,
  }));

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // 1. Branding Header
    doc.rect(0, 0, doc.page.width, 140).fill('#1F2937');

    doc.fillColor('#22C55E')
      .fontSize(28)
      .font('Helvetica-Bold')
      .text('RentChain', 50, 45);

    doc.fillColor('#FFFFFF')
      .fontSize(10)
      .font('Helvetica')
      .text('AFRICA\'S PROPERTY MANAGEMENT SYSTEM', 50, 75);

    doc.fontSize(20)
      .text(String(type).toUpperCase(), 300, 45, { align: 'right', width: 250 });

    doc.fontSize(10)
      .text(`STATUS: ${String(status).toUpperCase()}`, 300, 80, { align: 'right', width: 250 });

    // 2. Info Grid
    doc.fillColor('#1F2937');
    doc.strokeColor('#E5E7EB')
      .lineWidth(1)
      .moveTo(50, 160)
      .lineTo(550, 160)
      .stroke();

    doc.fontSize(9).font('Helvetica-Bold').text('ISSUED BY:', 50, 180);
    doc.fontSize(11).font('Helvetica').text(String(billedBy || 'RentChain Kenya'), 50, 195);

    doc.fontSize(9).font('Helvetica-Bold').text('BILL TO:', 50, 230);
    doc.fontSize(11).font('Helvetica').text(String(billedTo || 'Valued Customer'), 50, 245);

    doc.fontSize(9).font('Helvetica-Bold').text('RECEIPT NO:', 350, 180, { align: 'right', width: 200 });
    doc.fontSize(11).font('Helvetica').text(safeReceipt, 350, 195, { align: 'right', width: 200 });

    doc.fontSize(9).font('Helvetica-Bold').text('DATE:', 350, 215, { align: 'right', width: 200 });
    doc.fontSize(11).font('Helvetica').text(String(date || new Date().toLocaleDateString('en-KE')), 350, 230, { align: 'right', width: 200 });

    doc.fontSize(9).font('Helvetica-Bold').text('METHOD:', 350, 245, { align: 'right', width: 200 });
    doc.fontSize(11).font('Helvetica').text(String(paymentMethod || 'M-Pesa'), 350, 260, { align: 'right', width: 200 });

    // 3. Table Header
    const tableTop = 300;
    doc.rect(50, tableTop, 500, 25).fill('#1F2937');
    doc.fillColor('#FFFFFF').fontSize(10).font('Helvetica-Bold');
    doc.text('DESCRIPTION', 60, tableTop + 8);
    doc.text('AMOUNT', 450, tableTop + 8, { align: 'right', width: 90 });

    // Table Rows
    let currentY = tableTop + 35;
    doc.fillColor('#1F2937').font('Helvetica');

    normalizedItems.forEach((item) => {
      doc.text(item.description.toUpperCase(), 60, currentY, { width: 360 });
      doc.text(formatItemAmount(item, currency), 450, currentY, { align: 'right', width: 90 });
      currentY += 25;

      doc.strokeColor('#F3F4F6')
        .moveTo(50, currentY - 5)
        .lineTo(550, currentY - 5)
        .stroke();
    });

    // 4. Summary & Stamp
    currentY += 10;
    doc.rect(380, currentY, 170, 35).fill('#F3F4F6');
    doc.fillColor('#1F2937').fontSize(14).font('Helvetica-Bold');
    doc.text(`TOTAL: ${currency} ${formatMoney(totalAmount)}`, 390, currentY + 12, { align: 'right', width: 150 });

    if (status === 'PAID') {
      doc.circle(100, currentY + 60, 40).lineWidth(3).stroke('#22C55E');
      doc.fillColor('#22C55E').fontSize(9).font('Helvetica').text('OFFICIALLY', 60, currentY + 48, { width: 80, align: 'center' });
      doc.fontSize(12).font('Helvetica-Bold').text('VERIFIED', 60, currentY + 62, { width: 80, align: 'center' });
    }

    // 5. Footer
    doc.fillColor('#9CA3AF')
      .fontSize(8)
      .font('Helvetica-Oblique')
      .text('Important: This is an electronically generated document. No physical signature is required.', 50, 720);
    doc.text('Payments are final and subject to RentChain terms and conditions.', 50, 735);
    doc.font('Helvetica')
      .text(`Generated automatically by RentChain Smart OS | Ref: ${safeReceipt}`, 50, 750);

    doc.end();
  });
};
