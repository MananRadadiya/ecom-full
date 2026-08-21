const PDFDocument = require('pdfkit');

/**
 * Streams a packing slip PDF for an order to the given response.
 * Deliberately EXCLUDES selling price, MRP, GST, discounts and payment totals.
 *
 * @param {Object} order - a populated order document
 * @param {import('express').Response} res
 */
function generatePackingSlip(order, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  doc.pipe(res);

  const addr = order.deliveryAddress || {};

  // â”€â”€ Header â”€â”€
  doc.fontSize(20).fillColor('#000').text('PACKING SLIP', { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(10).fillColor('#555')
    .text(`Order ID: ${order.orderId}`, { align: 'center' })
    .text(`Order Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, { align: 'center' });
  doc.moveDown();
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#dddddd').stroke();
  doc.moveDown();

  // â”€â”€ Delivery details â”€â”€
  doc.fillColor('#000').fontSize(12).text('Deliver To', { underline: true });
  doc.moveDown(0.3).fontSize(10).fillColor('#333');
  doc.text(addr.name || '-');
  doc.text([addr.addressLine1, addr.addressLine2].filter(Boolean).join(', '));
  doc.text(`${addr.city || ''}, ${addr.state || ''} - ${addr.pincode || ''}`);
  if (addr.landmark) doc.text(`Landmark: ${addr.landmark}`);
  if (addr.mobile) doc.text(`Contact: ${addr.mobile}`);
  if (order.expectedDeliveryDate) {
    doc.text(`Expected Delivery: ${new Date(order.expectedDeliveryDate).toLocaleDateString('en-IN')}`);
  }
  doc.moveDown();

  // â”€â”€ Items table header â”€â”€
  const startX = 50;
  let y = doc.y + 5;
  doc.fontSize(10).fillColor('#000');
  doc.text('Pack', startX, y);
  doc.text('Item', startX + 45, y);
  doc.text('Variant', startX + 280, y);
  doc.text('Qty', startX + 430, y);
  y += 15;
  doc.moveTo(startX, y).lineTo(545, y).strokeColor('#dddddd').stroke();
  y += 8;

  // â”€â”€ Items rows â”€â”€
  doc.fillColor('#333');
  (order.items || []).forEach((item) => {
    doc.rect(startX, y, 12, 12).strokeColor('#888888').stroke(); // packing checkbox
    doc.text(item.name || '-', startX + 45, y, { width: 225 });
    doc.text(item.variantName || '-', startX + 280, y, { width: 140 });
    doc.text(String(item.quantity ?? '-'), startX + 430, y);

    const rowHeight = Math.max(
      doc.heightOfString(item.name || '-', { width: 225 }),
      18
    );
    y += rowHeight + 6;

    if (y > 760) {
      doc.addPage();
      y = 50;
    }
    doc.y = y;
  });

  doc.moveDown(2);
  doc.fontSize(8).fillColor('#999999')
    .text('This is a packing slip and not a tax invoice.', { align: 'center' });

  doc.end();
}

module.exports = { generatePackingSlip };