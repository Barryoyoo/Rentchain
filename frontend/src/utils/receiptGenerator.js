import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const formatMoney = (value) => Number(value || 0).toLocaleString('en-KE');

/**
 * Generates a professional branded PDF receipt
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
  const totalAmount = Number(amount || 0);
  const safeReceipt = receiptNumber || `RC-${Date.now()}`;
  const normalizedItems = (items.length > 0 ? items : [{ description: type, amount: totalAmount }]).map((item) => ({
    description: String(item.description || 'Item'),
    amount: Number(item.amount || 0),
  }));

  // 1. Branding Header
  doc.setFillColor(31, 41, 55);
  doc.rect(0, 0, pageWidth, 50, 'F');

  doc.setTextColor(34, 197, 94);
  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.text('RentChain', 15, 25);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('AFRICA\'S SMART PROPERTY OS', 15, 33);

  doc.setFontSize(22);
  doc.text(type, pageWidth - 15, 25, { align: 'right' });

  doc.setFontSize(10);
  doc.text(`STATUS: ${String(status).toUpperCase()}`, pageWidth - 15, 33, { align: 'right' });

  // 2. Info Grid
  doc.setTextColor(50, 50, 50);
  doc.setDrawColor(229, 231, 235);
  doc.line(15, 60, pageWidth - 15, 60);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('ISSUED BY:', 15, 70);
  doc.text('BILL TO:', 15, 95);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(String(billedBy || 'RentChain Kenya'), 15, 77);
  doc.text(String(billedTo || 'Valued Customer'), 15, 102);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('RECEIPT NO:', pageWidth - 15, 70, { align: 'right' });
  doc.text('DATE:', pageWidth - 15, 82, { align: 'right' });
  doc.text('METHOD:', pageWidth - 15, 94, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(safeReceipt, pageWidth - 15, 77, { align: 'right' });
  doc.text(String(date || new Date().toLocaleDateString('en-KE')), pageWidth - 15, 89, { align: 'right' });
  doc.text(String(paymentMethod || 'M-Pesa'), pageWidth - 15, 101, { align: 'right' });

  // 3. Items Table
  autoTable(doc, {
    startY: 115,
    head: [['DESCRIPTION', 'AMOUNT']],
    body: normalizedItems.map((item) => [
      item.description.toUpperCase(),
      `${currency} ${formatMoney(item.amount)}`,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [31, 41, 55], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
    bodyStyles: { textColor: [50, 50, 50] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
    styles: { fontSize: 10, cellPadding: 5 },
  });

  // 4. Summary & Stamp
  const finalY = (doc.lastAutoTable?.finalY || 180) + 15;

  doc.setFillColor(243, 244, 246);
  doc.rect(pageWidth - 85, finalY - 5, 70, 20, 'F');
  doc.setTextColor(31, 41, 55);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`TOTAL: ${currency} ${formatMoney(totalAmount)}`, pageWidth - 15, finalY + 8, { align: 'right' });

  if (status === 'PAID') {
    doc.setDrawColor(34, 197, 94);
    doc.setLineWidth(1.5);
    doc.circle(40, finalY + 15, 18, 'S');

    doc.setTextColor(34, 197, 94);
    doc.setFontSize(10);
    doc.text('OFFICIALLY', 40, finalY + 12, { align: 'center' });
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('VERIFIED', 40, finalY + 18, { align: 'center' });

    doc.setFillColor(31, 41, 55);
    doc.rect(pageWidth - 45, finalY + 30, 30, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(6);
    doc.text('SCAN TO VERIFY', pageWidth - 30, finalY + 58, { align: 'center' });
  }

  // 5. Legal Footer
  doc.setTextColor(156, 163, 175);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('Important: This is an electronically generated document. No physical signature is required.', 15, 275);
  doc.text('Payments are final and subject to RentChain terms and conditions.', 15, 280);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated on ${new Date().toISOString()} | Ref: ${safeReceipt}`, 15, 285);

  doc.save(`${safeReceipt}_Receipt.pdf`);
};
