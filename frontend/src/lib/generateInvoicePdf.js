import { jsPDF } from 'jspdf';


export function generateInvoicePdf(order) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentW = pageW - margin * 2;

  // ─── Color Palette ────────────────
  const PRIMARY   = [22, 163, 74];   // green-600
  const INK       = [17, 24, 39];    // gray-900
  const MUTED     = [107, 114, 128]; // gray-500
  const LIGHT_BG  = [240, 253, 244]; // green-50
  const LINE      = [229, 231, 235]; // gray-200
  const WHITE     = [255, 255, 255];
  const ACCENT_BG = [16, 185, 129];  // emerald-500

  // ─── Safe Helpers ───────────────────
  const fmt = (n) => {
    const amount = Math.round(n ?? 0);
    
    const str = String(Math.abs(amount));
    let result = '';
    if (str.length <= 3) {
      result = str;
    } else {
      const last3 = str.slice(-3);
      const rest = str.slice(0, -3);
      const groups = [];
      for (let i = rest.length; i > 0; i -= 2) {
        groups.unshift(rest.slice(Math.max(0, i - 2), i));
      }
      result = groups.join(',') + ',' + last3;
    }
    return `Rs. ${amount < 0 ? '-' : ''}${result}`;
  };

  
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const fmtDate = (d) => {
    const dt = new Date(d);
    return `${dt.getDate()} ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
  };

  
  const safe = (str) =>
    String(str ?? '-').replace(/[^\x00-\xFF]/g, (ch) => {
      if (ch === '\u2014' || ch === '\u2013') return '-'; 
      if (ch === '\u20B9') return 'Rs.';                   
      if (ch === '\u202F' || ch === '\u00A0') return ' ';
      return '';
    });

  let y = 0;

  // ─── Header Banner ──
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, pageW, 90, 'F');

  // Brand name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(...WHITE);
  doc.text('GroceryHub', margin, 42);

  // Tagline
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(187, 247, 208); 
  doc.text('Fresh, without the wait', margin, 60);

  // "INVOICE" label on right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(...WHITE);
  doc.text('INVOICE', pageW - margin, 50, { align: 'right' });

  y = 110;

  // ─── Order Meta Row ────
  const metaLabel = (label, value, x) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(label, x, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(...INK);
    doc.text(safe(value), x, y + 14);
  };

  metaLabel('ORDER ID', `#${order.id}`, margin);
  metaLabel('DATE', fmtDate(order.createdAt), margin + 160);
  metaLabel('PAYMENT', order.paymentMethod ?? '-', margin + 310);

  // Status badge (right side)
  const statusLabel = (order.status ?? '')
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  const isPaid = ['delivered', 'out_for_delivery', 'packed', 'confirmed'].includes(order.status);
  const badgeColor = isPaid ? ACCENT_BG : [239, 68, 68];
  const badgeX = pageW - margin - 70;
  doc.setFillColor(...badgeColor);
  doc.roundedRect(badgeX, y - 4, 80, 22, 4, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...WHITE);
  doc.text(statusLabel, badgeX + 40, y + 9, { align: 'center' });

  y += 45;

  // ─── Divider ────
  doc.setDrawColor(...LINE);
  doc.setLineWidth(1);
  doc.line(margin, y, pageW - margin, y);

  y += 20;

  // ─── Billing / Shipping Address ───────
  const addr = order.shippingAddress ?? {};
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text('BILL TO / SHIP TO', margin, y);

  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...INK);
  doc.text(safe(addr.name ?? '-'), margin, y);

  y += 15;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);

  const addrLines = [
    [addr.addressLine1, addr.addressLine2].filter(Boolean).join(', '),
    [addr.city, addr.state].filter(Boolean).join(', ') +
      (addr.pincode ? ` - ${addr.pincode}` : ''),
    addr.phone ? `Phone: +91 ${addr.phone}` : '',
  ].filter(Boolean);

  addrLines.forEach((line) => {
    doc.text(safe(line), margin, y);
    y += 13;
  });

  y += 10;

  // ─── Items Table Header ────
  const colItem  = margin;
  const colQty   = margin + contentW * 0.55;
  const colPrice = margin + contentW * 0.72;
  const colTotal = pageW - margin;

  doc.setFillColor(...LIGHT_BG);
  doc.rect(margin, y, contentW, 24, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...PRIMARY);
  doc.text('ITEM',       colItem + 8, y + 15);
  doc.text('QTY',        colQty,      y + 15);
  doc.text('UNIT PRICE', colPrice,    y + 15);
  doc.text('TOTAL',      colTotal,    y + 15, { align: 'right' });

  y += 24;

  // ─── Items Rows ────
  (order.items ?? []).forEach((item, idx) => {
    const rowH = 32;
    if (idx % 2 === 1) {
      doc.setFillColor(249, 250, 251);
      doc.rect(margin, y, contentW, rowH, 'F');
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    const nameLines = doc.splitTextToSize(safe(item.name ?? '-'), contentW * 0.52);
    doc.text(nameLines, colItem + 8, y + 12);

    doc.setTextColor(...MUTED);
    doc.text(String(item.quantity ?? 1), colQty, y + 18);
    doc.setTextColor(...INK);
    doc.text(fmt(item.price), colPrice, y + 18);
    doc.setFont('helvetica', 'bold');
    doc.text(fmt((item.price ?? 0) * (item.quantity ?? 1)), colTotal, y + 18, { align: 'right' });

    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.5);
    doc.line(margin, y + rowH, pageW - margin, y + rowH);

    y += rowH;
  });

  y += 16;

  // ─── Totals Block ────
  const totalBlockX = pageW - margin - 200;
  const totalBlockW = 200;

  const addTotalRow = (label, value, bold = false, color = INK) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 11 : 10);
    doc.setTextColor(...MUTED);
    doc.text(label, totalBlockX, y);
    doc.setTextColor(...color);
    doc.text(value, totalBlockX + totalBlockW, y, { align: 'right' });
    y += 18;
  };

  addTotalRow('Item Total', fmt(order.totalAmount));
  if ((order.discountAmount ?? 0) > 0) {
    addTotalRow('Discount', `-${fmt(order.discountAmount)}`, false, [5, 150, 105]);
  }
  addTotalRow('Shipping', order.shippingFee === 0 ? 'FREE' : fmt(order.shippingFee));

  // Grand total separator line
  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(1.5);
  doc.line(totalBlockX, y, totalBlockX + totalBlockW, y);
  y += 10;

  // Grand total highlighted row
  doc.setFillColor(...LIGHT_BG);
  doc.roundedRect(totalBlockX - 8, y - 4, totalBlockW + 8, 26, 4, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...PRIMARY);
  doc.text('Grand Total', totalBlockX, y + 13);
  doc.text(fmt(order.finalAmount), totalBlockX + totalBlockW, y + 13, { align: 'right' });

  y += 40;

  // ─── Footer ───────
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.5);
  doc.line(margin, pageH - 50, pageW - margin, pageH - 50);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(
    'Thank you for shopping with GroceryHub!  For support, contact help@groceryhub.in',
    pageW / 2, pageH - 34, { align: 'center' }
  );
  doc.text(
    'This is a computer-generated invoice and does not require a signature.',
    pageW / 2, pageH - 20, { align: 'center' }
  );

  // ─── Save ─────
  doc.save(`GroceryHub_Invoice_${order.id}.pdf`);
}
