import { jsPDF } from 'jspdf';
import { GROCERYHUB_LOGO_PNG } from './logoBase64.js';

/**
 * Standard HSN code resolution for Indian grocery items.
 */
function getHsnCode(item) {
  if (item.hsn || item.hsnCode || item.hsn_code) {
    return String(item.hsn || item.hsnCode || item.hsn_code);
  }
  const name = String(item.name || item.product?.name || '').toLowerCase();
  if (name.includes('masala') || name.includes('turmeric') || name.includes('chilli') || name.includes('chili') || name.includes('spice') || name.includes('cumin') || name.includes('coriander') || name.includes('pepper') || name.includes('powder')) return '0910';
  if (name.includes('salt')) return '2501';
  if (name.includes('oil') || name.includes('ghee') || name.includes('mustard')) return '1514';
  if (name.includes('rice') || name.includes('atta') || name.includes('flour') || name.includes('wheat') || name.includes('dal') || name.includes('pulse')) return '1006';
  if (name.includes('sugar') || name.includes('jaggery')) return '1701';
  if (name.includes('tea') || name.includes('coffee')) return '0902';
  if (name.includes('milk') || name.includes('butter') || name.includes('cheese') || name.includes('paneer') || name.includes('curd') || name.includes('yogurt')) return '0401';
  if (name.includes('bhujia') || name.includes('chips') || name.includes('namkeen') || name.includes('snack') || name.includes('kurkure') || name.includes('biscuit') || name.includes('cookie') || name.includes('toast') || name.includes('bread')) return '2106';
  if (name.includes('soap') || name.includes('detergent') || name.includes('wash') || name.includes('cleaner') || name.includes('shampoo')) return '3401';
  if (name.includes('juice') || name.includes('drink') || name.includes('beverage') || name.includes('water')) return '2202';
  return '2106';
}

/**
 * State to GST State Code mapping.
 */
function getGstStateCode(stateName) {
  if (!stateName) return '06';
  const clean = String(stateName).toLowerCase().trim();
  const codes = {
    'jammu and kashmir': '01',
    'himachal pradesh': '02',
    'punjab': '03',
    'chandigarh': '04',
    'uttarakhand': '05',
    'haryana': '06',
    'delhi': '07',
    'rajasthan': '08',
    'uttar pradesh': '09',
    'bihar': '10',
    'sikkim': '11',
    'arunachal pradesh': '12',
    'nagaland': '13',
    'manipur': '14',
    'mizoram': '15',
    'tripura': '16',
    'meghalaya': '17',
    'assam': '18',
    'west bengal': '19',
    'jharkhand': '20',
    'odisha': '21',
    'chhattisgarh': '22',
    'madhya pradesh': '23',
    'gujarat': '24',
    'maharashtra': '27',
    'andhra pradesh': '37',
    'karnataka': '29',
    'goa': '30',
    'kerala': '32',
    'tamil nadu': '33',
    'telangana': '36',
  };
  return codes[clean] || '06';
}

/**
 * Convert numerical amount into Indian currency words with rupees & paise.
 */
function numberToWordsINR(amount) {
  const val = Number(amount || 0);
  if (val <= 0) return 'Rupees Zero Only';

  const rupees = Math.floor(val);
  const paise = Math.round((val - rupees) * 100);

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertBelowThousand(n) {
    let str = '';
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
      if (n > 0) str += 'and ';
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) {
      str += ones[n] + ' ';
    }
    return str.trim();
  }

  function convertNumber(num) {
    let words = '';
    let n = num;

    const crore = Math.floor(n / 10000000);
    n %= 10000000;
    const lakh = Math.floor(n / 100000);
    n %= 100000;
    const thousand = Math.floor(n / 1000);
    n %= 1000;
    const rem = n;

    if (crore > 0) words += convertBelowThousand(crore) + ' Crore ';
    if (lakh > 0) words += convertBelowThousand(lakh) + ' Lakh ';
    if (thousand > 0) words += convertBelowThousand(thousand) + ' Thousand ';
    if (rem > 0) words += convertBelowThousand(rem) + ' ';

    return words.trim();
  }

  let result = 'Rupees ' + (rupees > 0 ? convertNumber(rupees) : 'Zero');
  if (paise > 0) {
    result += ' and ' + convertBelowThousand(paise) + ' Paise';
  }
  return result + ' Only';
}

/**
 * Clean strings to avoid jsPDF encoding artifacts.
 */
function safeText(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[^\x00-\xFF]/g, (ch) => {
    if (ch === '\u2014' || ch === '\u2013') return '-';
    if (ch === '\u20B9') return 'Rs. ';
    if (ch === '\u202F' || ch === '\u00A0') return ' ';
    if (ch === '\u2022') return '*';
    return '';
  });
}

/**
 * Format INR currency string.
 */
function formatCurrency(n) {
  const val = Number(n || 0);
  const isNegative = val < 0;
  const absVal = Math.abs(val);
  const formatted = absVal.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${isNegative ? '-' : ''}Rs. ${formatted}`;
}

/**
 * Format mobile / phone numbers cleanly.
 */
function formatPhoneNumber(phone) {
  if (!phone) return 'N/A';
  const clean = String(phone).replace(/\s+/g, '').replace(/[^\d+]/g, '');
  if (clean.startsWith('+91')) {
    return `+91 ${clean.slice(3)}`;
  }
  if (clean.length === 10) {
    return `+91 ${clean}`;
  }
  if (clean.startsWith('91') && clean.length === 12) {
    return `+91 ${clean.slice(2)}`;
  }
  return clean;
}

/**
 * Deduplicates and formats street address lines.
 */
function cleanStreetAddress(line1, line2, landmark) {
  const l1 = (line1 || '').trim();
  const l2 = (line2 || '').trim();
  let street = l1;
  if (l2 && l2.toLowerCase() !== l1.toLowerCase()) {
    if (l2.toLowerCase().includes(l1.toLowerCase())) {
      street = l2;
    } else if (!l1.toLowerCase().includes(l2.toLowerCase())) {
      street = `${l1}, ${l2}`;
    }
  }
  if (landmark && !street.toLowerCase().includes(landmark.toLowerCase())) {
    street += `, Near ${landmark}`;
  }
  return street || 'Delivery Address on File';
}

/**
 * Formats date into standard Indian invoice timestamp.
 */
function formatInvoiceDate(d) {
  const dt = d ? new Date(d) : new Date();
  if (isNaN(dt.getTime())) return new Date().toLocaleDateString('en-IN');
  const day = String(dt.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[dt.getMonth()];
  const year = dt.getFullYear();
  let hours = dt.getHours();
  const minutes = String(dt.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${day} ${month} ${year}, ${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
}

/**
 * Generates a spacious, modern, Indian GST-compliant Tax Invoice PDF.
 */
export function generateInvoicePdf(order, options = {}) {
  if (!order) {
    throw new Error('Order details are required to generate invoice.');
  }

  // ─── Extract & Normalize Order Data ─────────────────────
  const rawId = order.id || order._id || order.orderId || '1001';
  const orderNumStr = String(order.id || rawId).replace(/\D/g, '') || String(rawId).replace(/^#/, '');
  const orderYear = new Date(order.createdAt || Date.now()).getFullYear();
  const invoiceNumber = `GH-INV-${orderYear}-${orderNumStr.padStart(6, '0')}`;
  const orderCode = String(order.orderId || `#${order.id || orderNumStr}`);

  // Normalized items
  const items = (order.items || []).map((it, idx) => {
    const name = it.name || it.product?.name || it.productInfo?.name || `Item ${idx + 1}`;
    const variantName = it.variantName || it.variant_name || it.variant?.name || '';
    const quantity = Number(it.quantity || 1);
    const unitPrice = Number(it.price || it.unitPrice || 0);
    const mrp = Number(it.mrp || it.product?.mrp || unitPrice);
    const total = Number(it.total || unitPrice * quantity);
    const hsn = getHsnCode(it);
    return { name, variantName, quantity, unitPrice, mrp, total, hsn };
  });

  // Calculate totals
  const grossItemsTotal = items.reduce((sum, it) => sum + (it.mrp * it.quantity), 0);
  const itemsEffectiveTotal = items.reduce((sum, it) => sum + it.total, 0);
  const subtotal = Number(order.subtotal ?? order.totalAmount ?? itemsEffectiveTotal);
  
  const productDiscount = Number(order.discount ?? order.offerDiscount ?? order.offer_discount ?? Math.max(0, grossItemsTotal - itemsEffectiveTotal));
  const couponDiscount = Number(order.couponDiscount ?? order.coupon_discount ?? 0);
  const totalDiscounts = productDiscount + couponDiscount || Number(order.discountAmount || 0);
  const deliveryFee = Number(order.deliveryCharge ?? order.shippingFee ?? 0);
  const grandTotal = Number(order.total ?? order.finalAmount ?? Math.max(0, subtotal - couponDiscount + deliveryFee));

  // GST Calculation (Grocery standard: 5% composite GST split into 2.5% CGST + 2.5% SGST)
  const netTaxableBasis = Math.max(0, grandTotal - deliveryFee);
  const taxableValue = Math.round((netTaxableBasis / 1.05) * 100) / 100;
  const totalGstAmount = Math.round((netTaxableBasis - taxableValue) * 100) / 100;
  const cgstAmount = Math.round((totalGstAmount / 2) * 100) / 100;
  const sgstAmount = Math.round((totalGstAmount - cgstAmount) * 100) / 100;

  // Recipient / Customer Data
  const deliveryAddr = order.deliveryAddress || order.shippingAddress || order.address || {};
  const customerName = deliveryAddr.name || order.user?.name || order.customerName || 'Valued Customer';
  const rawMobile = deliveryAddr.mobile || deliveryAddr.phone || order.user?.mobile || order.mobile || '';
  const customerMobile = formatPhoneNumber(rawMobile);
  const customerEmail = order.user?.email || order.email || 'customer@groceryhub.in';
  
  const city = deliveryAddr.city || 'Ahmedabad';
  const state = deliveryAddr.state || 'Gujarat';
  const stateCode = getGstStateCode(state);
  const pincode = deliveryAddr.pincode || deliveryAddr.pinCode || '';
  const cleanedStreet = cleanStreetAddress(deliveryAddr.addressLine1 || deliveryAddr.line1, deliveryAddr.addressLine2 || deliveryAddr.line2, deliveryAddr.landmark);
  const cityStatePin = [city, state].filter(Boolean).join(', ') + (pincode ? ` - ${pincode}` : '');

  const paymentMethod = String(order.paymentMethod || 'online').toUpperCase();
  const isPaid = ['delivered', 'packed', 'confirmed', 'out_for_delivery'].includes(order.status) || order.paymentStatus === 'paid';
  const paymentStatus = String(order.paymentStatus || (isPaid ? 'PAID' : 'PENDING')).toUpperCase();
  const orderStatus = String(order.status || 'PACKED').replace(/_/g, ' ').toUpperCase();

  // ─── Initialize jsPDF (A4 portrait) ────────────────────
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();   // 595.28 pt
  const pageH = doc.internal.pageSize.getHeight();  // 841.89 pt
  const margin = 36;
  const contentW = pageW - margin * 2;              // 523.28 pt

  // ─── Color Palette (Executive Corporate GroceryHub Theme) ────
  const C_NAVY     = [15, 23, 42];     // slate-900 (primary headers, title)
  const C_INK      = [30, 41, 59];     // slate-800 (body headings, strong text)
  const C_BODY     = [71, 85, 105];    // slate-600 (body content)
  const C_MUTED    = [148, 163, 184];  // slate-400 (labels, captions)
  const C_BORDER   = [226, 232, 240];  // slate-200 (cards, table rules)
  const C_BG_TINT  = [248, 250, 252];  // slate-50 (card backgrounds)
  const C_ACCENT   = [194, 94, 56];    // terracotta clay accent
  const C_GREEN    = [16, 185, 129];   // emerald-500 (success / paid)
  const C_WHITE    = [255, 255, 255];

  let y = 0;

  // ─── Top Brand Bar ───
  doc.setFillColor(...C_NAVY);
  doc.rect(0, 0, pageW, 5, 'F');
  doc.setFillColor(...C_ACCENT);
  doc.rect(margin, 5, contentW, 2, 'F');

  // ─── Header: Company Info (Left) & Tax Invoice Meta (Right) ───
  y = 26;

  // 1. Official GroceryHub Logo
  try {
    if (GROCERYHUB_LOGO_PNG) {
      doc.addImage(GROCERYHUB_LOGO_PNG, 'PNG', margin, y, 145, 34);
    }
  } catch (err) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...C_NAVY);
    doc.text('GroceryHub', margin, y + 24);
  }

  // 2. Right Side: Open, Spacious Tax Invoice Details Block (NO cramped box!)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...C_NAVY);
  doc.text('TAX INVOICE', pageW - margin, y + 16, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C_MUTED);
  doc.text('Original for Recipient / E-Commerce Supply', pageW - margin, y + 28, { align: 'right' });

  const drawHeaderMeta = (label, value, rowY, isBold = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...C_BODY);
    doc.text(label, pageW - margin - 150, rowY);
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setTextColor(...(isBold ? C_NAVY : C_INK));
    doc.text(safeText(value), pageW - margin, rowY, { align: 'right' });
  };

  drawHeaderMeta('Invoice No:', invoiceNumber, y + 46, true);
  drawHeaderMeta('Order Ref:', orderCode, y + 60);
  drawHeaderMeta('Invoice Date:', formatInvoiceDate(order.createdAt), y + 74);
  drawHeaderMeta('Place of Supply:', `${state} (Code: ${stateCode})`, y + 88);

  // Left Company Info
  const compY = y + 44;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...C_NAVY);
  doc.text('GroceryHub Retail Private Limited', margin, compY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C_BODY);
  doc.text('104, Green Park Avenue, Sector 18, Gurugram, Haryana - 122002', margin, compY + 13);
  doc.text('GSTIN: 27AABCU9603R1ZM   |   CIN: U52100HR2024PTC099881', margin, compY + 25);
  doc.text('FSSAI Central Lic. No: 11521018000234   |   PAN: AABCU9603R', margin, compY + 37);
  doc.text('Customer Support: support@groceryhub.in   |   Toll-Free: 1800-123-4567', margin, compY + 49);

  y = 126;

  // ─── Divider Line ───
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(1);
  doc.line(margin, y, pageW - margin, y);

  y += 12;

  // ─── Billed To & Shipped To Cards (Spacious Height & Typography) ───
  const cardW = (contentW - 14) / 2;
  const cardH = 88;

  // 1. BILLED TO CARD
  doc.setFillColor(...C_BG_TINT);
  doc.setDrawColor(...C_BORDER);
  doc.roundedRect(margin, y, cardW, cardH, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...C_ACCENT);
  doc.text('BILLED TO (CUSTOMER)', margin + 12, y + 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...C_NAVY);
  doc.text(safeText(customerName), margin + 12, y + 31);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...C_BODY);
  doc.text(`Phone: ${customerMobile}`, margin + 12, y + 45);
  doc.text(`Email: ${customerEmail}`, margin + 12, y + 57);
  doc.text(`GSTIN: Unregistered Consumer (B2C)`, margin + 12, y + 69);
  doc.text(`State: ${state} (State Code: ${stateCode})`, margin + 12, y + 80);

  // 2. SHIPPED TO CARD
  const shipCardX = margin + cardW + 14;
  doc.setFillColor(...C_BG_TINT);
  doc.setDrawColor(...C_BORDER);
  doc.roundedRect(shipCardX, y, cardW, cardH, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...C_ACCENT);
  doc.text('SHIPPED TO (DELIVERY ADDRESS)', shipCardX + 12, y + 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...C_NAVY);
  doc.text(safeText(customerName), shipCardX + 12, y + 31);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...C_BODY);

  const streetLines = doc.splitTextToSize(safeText(cleanedStreet), cardW - 24);
  doc.text(streetLines.slice(0, 2), shipCardX + 12, y + 45);

  const hasCityInStreet = cleanedStreet.toLowerCase().includes(city.toLowerCase()) && (pincode ? cleanedStreet.includes(pincode) : true);
  if (!hasCityInStreet && cityStatePin) {
    const cityY = y + 45 + (streetLines.length > 1 ? 13 : 0);
    doc.text(safeText(cityStatePin), shipCardX + 12, Math.min(cityY + 12, y + 68));
  }

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...C_GREEN);
  doc.text('* Instant Express Delivery (15-30 Mins)', shipCardX + 12, y + 80);

  y += cardH + 12;

  // ─── Order & Payment Status Bar ───
  doc.setFillColor(...C_BG_TINT);
  doc.setDrawColor(...C_BORDER);
  doc.roundedRect(margin, y, contentW, 24, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...C_BODY);
  doc.text('Payment Method:', margin + 10, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...C_NAVY);
  doc.text(paymentMethod === 'COD' ? 'Cash on Delivery (COD)' : `Online Payment (${paymentMethod})`, margin + 92, y + 15);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...C_BODY);
  doc.text('Payment Status:', margin + 255, y + 15);
  doc.setTextColor(...(paymentStatus === 'PAID' ? C_GREEN : [217, 119, 6]));
  doc.text(`[ ${paymentStatus} ]`, margin + 332, y + 15);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...C_BODY);
  doc.text('Order Status:', margin + 400, y + 15);
  doc.setTextColor(...C_NAVY);
  doc.text(orderStatus, margin + 462, y + 15);

  y += 34;

  // ─── Items Table Header ───
  const colIndexX   = margin + 8;
  const colDescX    = margin + 28;
  const colHsnX     = margin + 230;
  const colQtyX     = margin + 280;
  const colPriceX   = margin + 340;
  const colDiscX    = margin + 400;
  const colTaxableX = margin + 460;
  const colTotalX   = pageW - margin - 8;

  const tableHeaderH = 24;
  doc.setFillColor(...C_NAVY);
  doc.rect(margin, y, contentW, tableHeaderH, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...C_WHITE);
  doc.text('#', colIndexX, y + 15);
  doc.text('ITEM DESCRIPTION & VARIANT', colDescX, y + 15);
  doc.text('HSN', colHsnX, y + 15);
  doc.text('QTY', colQtyX, y + 15, { align: 'right' });
  doc.text('UNIT PRICE', colPriceX, y + 15, { align: 'right' });
  doc.text('DISCOUNT', colDiscX, y + 15, { align: 'right' });
  doc.text('TAXABLE', colTaxableX, y + 15, { align: 'right' });
  doc.text('TOTAL', colTotalX, y + 15, { align: 'right' });

  y += tableHeaderH;

  // ─── Table Rows (Generous 28-30pt row height) ───
  items.forEach((item, index) => {
    const rowH = 28;

    // Alternating zebra background
    if (index % 2 === 1) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, y, contentW, rowH, 'F');
    }

    // Row border line
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.75);
    doc.line(margin, y + rowH, pageW - margin, y + rowH);

    // Index
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...C_MUTED);
    doc.text(String(index + 1), colIndexX, y + 17);

    // Name + Variant
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...C_NAVY);

    const displayName = item.variantName ? `${item.name} (${item.variantName})` : item.name;
    const nameLines = doc.splitTextToSize(safeText(displayName), 195);
    doc.text(nameLines[0] || '', colDescX, y + 17);

    // HSN Code
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...C_BODY);
    doc.text(item.hsn, colHsnX, y + 17);

    // Qty
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...C_NAVY);
    doc.text(String(item.quantity), colQtyX, y + 17, { align: 'right' });

    // Unit Price
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...C_BODY);
    doc.text(formatCurrency(item.unitPrice), colPriceX, y + 17, { align: 'right' });

    // Discount
    const itemDiscount = Math.max(0, (item.mrp - item.unitPrice) * item.quantity);
    doc.setTextColor(...(itemDiscount > 0 ? C_GREEN : C_MUTED));
    doc.text(itemDiscount > 0 ? `-${formatCurrency(itemDiscount)}` : '-', colDiscX, y + 17, { align: 'right' });

    // Taxable
    const itemTaxable = Math.round((item.total / 1.05) * 100) / 100;
    doc.setTextColor(...C_BODY);
    doc.text(formatCurrency(itemTaxable), colTaxableX, y + 17, { align: 'right' });

    // Total
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...C_NAVY);
    doc.text(formatCurrency(item.total), colTotalX, y + 17, { align: 'right' });

    y += rowH;
  });

  // Table bottom border
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(1.2);
  doc.line(margin, y, pageW - margin, y);

  y += 16;

  // ─── Lower Section: Tax Summary (Left) & Grand Totals Block (Right) ───
  const lowerBlockW = (contentW - 14) / 2;

  // 1. LEFT SIDE: TAX BREAKDOWN & VERIFICATION
  const taxBoxX = margin;
  const taxBoxW = lowerBlockW;
  const taxBoxH = 145;

  doc.setFillColor(...C_BG_TINT);
  doc.setDrawColor(...C_BORDER);
  doc.roundedRect(taxBoxX, y, taxBoxW, taxBoxH, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...C_NAVY);
  doc.text('TAX BREAKDOWN & GST SUMMARY', taxBoxX + 12, y + 16);

  // Tax Table Headers
  const taxTblY = y + 28;
  doc.setFillColor(235, 239, 245);
  doc.rect(taxBoxX + 10, taxTblY, taxBoxW - 20, 16, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...C_NAVY);
  doc.text('HSN/SAC', taxBoxX + 14, taxTblY + 11);
  doc.text('TAXABLE', taxBoxX + 90, taxTblY + 11, { align: 'right' });
  doc.text('CGST (2.5%)', taxBoxX + 140, taxTblY + 11, { align: 'right' });
  doc.text('SGST (2.5%)', taxBoxX + 190, taxTblY + 11, { align: 'right' });
  doc.text('TOTAL TAX', taxBoxX + taxBoxW - 14, taxTblY + 11, { align: 'right' });

  // Tax Table Value Row
  const taxValY = taxTblY + 26;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C_BODY);
  doc.text('2106', taxBoxX + 14, taxValY);
  doc.text(formatCurrency(taxableValue), taxBoxX + 90, taxValY, { align: 'right' });
  doc.text(formatCurrency(cgstAmount), taxBoxX + 140, taxValY, { align: 'right' });
  doc.text(formatCurrency(sgstAmount), taxBoxX + 190, taxValY, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...C_NAVY);
  doc.text(formatCurrency(totalGstAmount), taxBoxX + taxBoxW - 14, taxValY, { align: 'right' });

  // Authenticity & Digital Signature Seal in Left Box
  const sealY = y + 74;
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(0.75);
  doc.line(taxBoxX + 12, sealY, taxBoxX + taxBoxW - 12, sealY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...C_GREEN);
  doc.text('* 100% GroceryHub Freshness Guarantee', taxBoxX + 12, sealY + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...C_BODY);
  doc.text('Instant replacement / refund for damaged items within 48h.', taxBoxX + 12, sealY + 28);
  doc.text('Digitally Signed & Validated by GroceryHub Operations System.', taxBoxX + 12, sealY + 40);
  doc.text(`Verification Auth Token: ${orderCode}`, taxBoxX + 12, sealY + 52);

  // 2. RIGHT SIDE: FINANCIAL TOTALS BLOCK
  const totBoxX = margin + lowerBlockW + 14;
  const totBoxW = lowerBlockW;
  const totBoxH = 145;

  doc.setFillColor(...C_BG_TINT);
  doc.setDrawColor(...C_BORDER);
  doc.roundedRect(totBoxX, y, totBoxW, totBoxH, 5, 5, 'FD');

  let totY = y + 18;
  const addTotRow = (label, valueStr, isBold = false, valColor = C_INK, fontSize = 8.5) => {
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...(isBold ? C_NAVY : C_BODY));
    doc.text(label, totBoxX + 14, totY);
    doc.setTextColor(...valColor);
    doc.text(valueStr, totBoxX + totBoxW - 14, totY, { align: 'right' });
    totY += 15;
  };

  addTotRow('Gross Items Total (MRP)', formatCurrency(grossItemsTotal || subtotal));
  if (totalDiscounts > 0) {
    addTotRow('Total Discounts Applied', `-${formatCurrency(totalDiscounts)}`, false, C_GREEN);
  }
  addTotRow('Delivery & Handling Fee', deliveryFee === 0 ? 'FREE' : formatCurrency(deliveryFee), false, deliveryFee === 0 ? C_GREEN : C_INK);
  addTotRow('Total Taxable Value', formatCurrency(taxableValue));
  addTotRow('Total GST (CGST + SGST @ 5%)', formatCurrency(totalGstAmount));

  totY += 2;
  // Grand Total Highlight Banner
  const grandTotalH = 28;
  doc.setFillColor(...C_NAVY);
  doc.roundedRect(totBoxX + 10, totY, totBoxW - 20, grandTotalH, 4, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...C_WHITE);
  doc.text('GRAND TOTAL', totBoxX + 20, totY + 18);
  doc.setFontSize(12);
  doc.text(formatCurrency(grandTotal), totBoxX + totBoxW - 20, totY + 18, { align: 'right' });

  y += taxBoxH + 14;

  // ─── Amount in Words Row (Spacious & Distinct) ───
  doc.setFillColor(254, 243, 199); // warm amber-50
  doc.setDrawColor(251, 191, 36);  // amber-400
  doc.setLineWidth(0.75);
  doc.roundedRect(margin, y, contentW, 26, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(146, 64, 14); // amber-900
  doc.text('Amount in Words:', margin + 12, y + 17);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(...C_NAVY);
  doc.text(numberToWordsINR(grandTotal), margin + 98, y + 17);

  y += 38;

  // ─── Legal Signatory Declaration Box ───
  const signW = contentW;
  doc.setFillColor(...C_BG_TINT);
  doc.setDrawColor(...C_BORDER);
  doc.roundedRect(margin, y, signW, 42, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...C_NAVY);
  doc.text('Authorized Signatory · For GroceryHub Retail Private Limited', margin + 12, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...C_BODY);
  doc.text('This is a computer-generated tax invoice issued in accordance with Section 31 of the CGST Act, 2017.', margin + 12, y + 28);
  doc.text('All products supplied are genuine, fresh, and sourced through licensed FMCG distribution channels.', margin + 12, y + 37);

  // ─── Footer Section ───
  const footerY = pageH - 46;
  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(0.75);
  doc.line(margin, footerY, pageW - margin, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...C_MUTED);
  doc.text(
    'Declaration: We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.',
    pageW / 2, footerY + 14, { align: 'center' }
  );
  doc.text(
    'Thank you for shopping with GroceryHub!  |  Customer Support: support@groceryhub.in  |  Toll-Free: 1800-123-4567  |  Page 1 of 1',
    pageW / 2, footerY + 27, { align: 'center' }
  );

  // ─── Save / Return Document ───
  if (options.returnDoc) {
    return doc;
  }

  doc.save(`GroceryHub_Invoice_${orderNumStr}.pdf`);
  return doc;
}
