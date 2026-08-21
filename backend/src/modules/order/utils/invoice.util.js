const PDFDocument = require('pdfkit');

/**
 * Streams a PDF invoice for an order directly to the Express response.
 * Requires: npm i pdfkit  (in the backend folder)
 *
 * Usage in controller:
 *   res.setHeader('Content-Type', 'application/pdf');
 *   res.setHeader('Content-Disposition', `attachment; filename="invoice-${order.orderId}.pdf"`);
 *   streamInvoice(order, res);
 */
const INK = '#3a352f';
const MUTED = '#8a8378';
const ACCENT = '#b45c3a';
const LINE = '#e5e0d8';
const rupee = (n) => `Rs. ${Number(n || 0).toFixed(2)}`;

function streamInvoice(order, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  doc.pipe(res);

  const left = 48;
  const right = 547;

  // Header
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(22).text('GroceryHub', left, 48);
  doc.fillColor(MUTED).font('Helvetica').fontSize(9).text('Fresh, without the wait', left, 74);
  doc.fillColor(INK).font('Helvetica-Bold').fontSize(16).text('TAX INVOICE', 0, 52, { align: 'right' });
  doc.fillColor(MUTED).font('Helvetica').fontSize(9)
    .text(`Invoice #: ${order.orderId}`, 0, 74, { align: 'right' })
    .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, { align: 'right' });

  doc.moveTo(left, 100).lineTo(right, 100).strokeColor(LINE).stroke();

  // Bill to
  const a = order.deliveryAddress || {};
  doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(9).text('BILL TO', left, 116);
  doc.fillColor(INK).font('Helvetica').fontSize(10)
    .text(a.name || '', left, 130)
    .text(`${a.addressLine1 || ''}${a.addressLine2 ? ', ' + a.addressLine2 : ''}`, { width: 250 })
    .text(`${a.city || ''}, ${a.state || ''} - ${a.pincode || ''}`)
    .text(a.mobile || '');

  doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(9).text('PAYMENT', 320, 116);
  doc.fillColor(INK).font('Helvetica').fontSize(10)
    .text(`Method: ${(order.paymentMethod || '').toUpperCase()}`, 320, 130)
    .text(`Status: ${order.paymentStatus || ''}`)
    .text(`Order status: ${order.status || ''}`);

  // Items table
  let y = 210;
  doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(9);
  doc.text('ITEM', left, y);
  doc.text('QTY', 330, y, { width: 40, align: 'right' });
  doc.text('PRICE', 400, y, { width: 60, align: 'right' });
  doc.text('AMOUNT', 470, y, { width: 77, align: 'right' });
  y += 16;
  doc.moveTo(left, y).lineTo(right, y).strokeColor(LINE).stroke();
  y += 10;

  doc.font('Helvetica').fontSize(10).fillColor(INK);
  (order.items || []).forEach((it) => {
    const name = it.variantName ? `${it.name} (${it.variantName})` : it.name;
    doc.text(name, left, y, { width: 270 });
    doc.text(String(it.quantity), 330, y, { width: 40, align: 'right' });
    doc.text(rupee(it.price), 400, y, { width: 60, align: 'right' });
    doc.text(rupee(it.price * it.quantity), 470, y, { width: 77, align: 'right' });
    y += 22;
  });

  doc.moveTo(left, y).lineTo(right, y).strokeColor(LINE).stroke();
  y += 14;

  // Totals
  const row = (label, value, opts = {}) => {
    doc.font(opts.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(opts.bold ? 12 : 10)
      .fillColor(opts.accent ? ACCENT : INK);
    doc.text(label, 330, y, { width: 100, align: 'right' });
    doc.text(value, 440, y, { width: 107, align: 'right' });
    y += opts.bold ? 22 : 18;
  };
  row('Subtotal', rupee(order.subtotal));
  if (order.discount) row('Product discount', `- ${rupee(order.discount)}`);
  if (order.couponDiscount) row('Coupon', `- ${rupee(order.couponDiscount)}`, { accent: true });
  row('Delivery', order.deliveryCharge ? rupee(order.deliveryCharge) : 'FREE');
  row(`Taxable value`, rupee(order.taxableValue));
  row(`CGST (${(order.gstRate || 0) / 2}%)`, rupee(order.cgst));
  row(`SGST (${(order.gstRate || 0) / 2}%)`, rupee(order.sgst));
  y += 4;
  doc.moveTo(330, y).lineTo(right, y).strokeColor(LINE).stroke();
  y += 12;
  row('TOTAL', rupee(order.total), { bold: true });

  // Footer
  doc.fillColor(MUTED).font('Helvetica').fontSize(8)
    .text('This is a computer-generated invoice and does not require a signature.', left, 780, { align: 'center', width: right - left })
    .text('GroceryHub · support@groceryhub.example · GSTIN: 00XXXXX0000X0XX', { align: 'center', width: right - left });

  doc.end();
}

module.exports = { streamInvoice };
