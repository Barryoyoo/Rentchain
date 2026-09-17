import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const formatMoney = (value) => Number(value || 0).toLocaleString('en-KE');

/**
 * Generates a professional branded PDF receipt with logo header and ownership watermark
 */
export const generateReceiptPDF = ({
  type = 'OFFICIAL RECEIPT',
  receiptNumber,
  date,
  billedTo,
  billedBy = 'RentChain Kenya',
  amount,
  currency = 'KES',
  items = [],
  status = 'PAID',
  paymentMethod = 'M-Pesa'
}) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const totalAmount = Number(amount || 0);
  const safeReceipt = receiptNumber || `RC-${Date.now()}`;
  const normalizedItems = (items.length > 0 ? items : [{ description: type, amount: totalAmount }]).map((item) => ({
    description: String(item.description || 'Item'),
    amount: Number(item.amount || 0),
  }));

  // 1. Watermark on background for ownership
  try {
    if (doc.saveGraphicsState && doc.setGState) {
      doc.saveGraphicsState();
      doc.setGState(new doc.GState({ opacity: 0.15 }));
      doc.addImage('/logo.png', 'PNG', (pageWidth - 110) / 2, (pageHeight - 110) / 2, 110, 110);
      doc.restoreGraphicsState();
    }
  } catch {
    // Graceful fallback if image unavailable
  }

  // 2. Branding Header
  doc.setFillColor(20, 26, 23);
  doc.rect(0, 0, pageWidth, 45, 'F');

  try {
    doc.addImage('/logo-banner.png', 'PNG', 15, 12, 54, 17);
  } catch {
    doc.setTextColor(240, 245, 242);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('RentChain', 15, 24);
    doc.setTextColor(163, 201, 182);
    doc.setFontSize(9);
    doc.text('KENYA VERIFIED REAL ESTATE', 15, 32);
  }

  doc.setTextColor(240, 245, 242);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(String(type).toUpperCase(), pageWidth - 15, 22, { align: 'right' });

  doc.setTextColor(163, 201, 182);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`STATUS: ${String(status).toUpperCase()}`, pageWidth - 15, 30, { align: 'right' });

  // 3. Info Grid
  doc.setTextColor(18, 22, 20);
  doc.setDrawColor(226, 232, 228);
  doc.line(15, 55, pageWidth - 15, 55);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(99, 112, 105);
  doc.text('ISSUED BY:', 15, 65);
  doc.text('BILL TO:', 15, 88);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(18, 22, 20);
  doc.text(String(billedBy || 'RentChain Kenya'), 15, 72);
  doc.text(String(billedTo || 'Valued Customer'), 15, 95);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(99, 112, 105);
  doc.text('RECEIPT NO:', pageWidth - 15, 65, { align: 'right' });
  doc.text('DATE:', pageWidth - 15, 77, { align: 'right' });
  doc.text('METHOD:', pageWidth - 15, 89, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(18, 22, 20);
  doc.text(safeReceipt, pageWidth - 15, 72, { align: 'right' });
  doc.text(String(date || new Date().toLocaleDateString('en-KE')), pageWidth - 15, 84, { align: 'right' });
  doc.text(String(paymentMethod || 'M-Pesa'), pageWidth - 15, 96, { align: 'right' });

  // 4. Items Table
  autoTable(doc, {
    startY: 108,
    head: [['DESCRIPTION', 'AMOUNT']],
    body: normalizedItems.map((item) => [
      item.description.toUpperCase(),
      `${currency} ${formatMoney(item.amount)}`,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 47], textColor: [240, 245, 242], fontStyle: 'bold', halign: 'left' },
    bodyStyles: { textColor: [18, 22, 20] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
    styles: { fontSize: 9, cellPadding: 5 },
  });

  // 5. Summary & Stamp
  const finalY = (doc.lastAutoTable?.finalY || 160) + 12;

  doc.setFillColor(247, 249, 247);
  doc.rect(pageWidth - 85, finalY - 5, 70, 18, 'F');
  doc.setTextColor(30, 58, 47);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`TOTAL: ${currency} ${formatMoney(totalAmount)}`, pageWidth - 15, finalY + 6, { align: 'right' });

  if (status === 'PAID') {
    doc.setDrawColor(30, 58, 47);
    doc.setLineWidth(1.5);
    doc.circle(35, finalY + 14, 16, 'S');

    doc.setTextColor(30, 58, 47);
    doc.setFontSize(8);
    doc.text('OFFICIALLY', 35, finalY + 11, { align: 'center' });
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('VERIFIED', 35, finalY + 17, { align: 'center' });
  }

  // 6. Legal Footer
  doc.setTextColor(140, 155, 147);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('Electronically verified document. Valid without physical signature.', 15, 275);
  doc.text('Payments are processed securely via RentChain platform.', 15, 280);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated on ${new Date().toISOString()} | Ref: ${safeReceipt}`, 15, 285);

  doc.save(`${safeReceipt}_Receipt.pdf`);
};
