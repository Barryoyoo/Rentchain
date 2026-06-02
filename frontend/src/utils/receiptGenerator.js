import jsPDF from 'jspdf';
import 'jspdf-autotable';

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

  // 1. Branding Header
  doc.setFillColor(31, 41, 55); // Dark Charcoal
  doc.rect(0, 0, pageWidth, 50, 'F');

  // RentChain Logo Text
  doc.setTextColor(34, 197, 94); // Emerald Green
  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.text('RentChain', 15, 25);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('AFRICA\'S SMART PROPERTY OS', 15, 33);

  // Type & Status
  doc.setFontSize(22);
  doc.text(type, pageWidth - 15, 25, { align: 'right' });
  
  doc.setFontSize(10);
  doc.text(`STATUS: ${status.toUpperCase()}`, pageWidth - 15, 33, { align: 'right' });

  // 2. Info Grid
  doc.setTextColor(50, 50, 50);
  
  // Separator Line
  doc.setDrawColor(229, 231, 235);
  doc.line(15, 60, pageWidth - 15, 60);

  // Bill From / Bill To Columns
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('ISSUED BY:', 15, 70);
  doc.text('BILL TO:', 15, 95);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(billedBy, 15, 77);
  doc.text(billedTo, 15, 102);

  // Receipt Meta
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('RECEIPT NO:', pageWidth - 15, 70, { align: 'right' });
  doc.text('DATE:', pageWidth - 15, 82, { align: 'right' });
  doc.text('METHOD:', pageWidth - 15, 94, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(receiptNumber, pageWidth - 15, 77, { align: 'right' });
  doc.text(date, pageWidth - 15, 89, { align: 'right' });
  doc.text(paymentMethod, pageWidth - 15, 101, { align: 'right' });

  // 3. Items Table
  const tableColumn = ["DESCRIPTION", "AMOUNT"];
  const tableRows = items.map(item => [
    item.description.toUpperCase(),
    currency + " " + item.amount.toLocaleString()
  ]);

  doc.autoTable({
    startY: 115,
    head: [tableColumn],
    body: tableRows,
    theme: 'grid',
    headStyles: { fillColor: [31, 41, 55], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
    bodyStyles: { textColor: [50, 50, 50] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' }
    },
    styles: { fontSize: 10, cellPadding: 5 }
  });

  // 4. Summary & Stamp
  const finalY = doc.lastAutoTable.finalY + 15;
  
  // Total Box
  doc.setFillColor(243, 244, 246);
  doc.rect(pageWidth - 85, finalY - 5, 70, 20, 'F');
  doc.setTextColor(31, 41, 55);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`TOTAL: ${currency} ${amount.toLocaleString()}`, pageWidth - 15, finalY + 8, { align: 'right' });

  // Digital Security Stamp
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
    
    // QR Mockup
    doc.setFillColor(31, 41, 55);
    doc.rect(pageWidth - 45, finalY + 30, 30, 30);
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
  doc.text(`Generated on ${new Date().toISOString()} | Ref: ${receiptNumber}`, 15, 285);

  // Watermark
  doc.setTextColor(230, 230, 230);
  doc.setFontSize(60);
  doc.save(`${receiptNumber}_Receipt.pdf`);
};
