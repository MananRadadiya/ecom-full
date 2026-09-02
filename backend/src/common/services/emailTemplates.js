/**
 * GroceryHub Transactional Email Templates
 * Sleek, compact, high-converting, and modern email design.
 */
const path = require('path');
const fs = require('fs');
const env = require('../config/env.config');

// Helper to get Base64 Logo for standalone rendering & preview
let cachedLogoBase64 = null;
function getLogoDataUri() {
  if (cachedLogoBase64) return cachedLogoBase64;
  try {
    const logoPath = path.resolve(__dirname, '../../assets/logo.png');
    if (fs.existsSync(logoPath)) {
      const b64 = fs.readFileSync(logoPath).toString('base64');
      cachedLogoBase64 = `data:image/png;base64,${b64}`;
      return cachedLogoBase64;
    }
  } catch (err) {
    // Ignore error
  }
  return null;
}

// Helper to escape HTML characters
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Helper to format currency
function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

/**
 * Base Master Email Layout Wrapper
 */
function wrapInLayout({
  title,
  previewText,
  badgeText,
  badgeBg = '#ecfdf5',
  badgeColor = '#047857',
  badgeBorder = '#a7f3d0',
  orderId,
  content,
  ctaText,
  ctaUrl,
  logoSrc = null,
}) {
  const storeName = env.FROM_NAME || 'GroceryHub';
  const storeUrl = env.FRONTEND_URL || '#';
  const currentYear = new Date().getFullYear();

  // Prefer hosted HTTPS logo URL (Cloudinary / CDN) for email clients so no attachments appear in inbox snippets
  const resolvedLogo = logoSrc || env.LOGO_URL || 'https://res.cloudinary.com/dlmezu1n3/image/upload/v1788326142/groceryhub/branding/groceryhub_logo.png';

  return `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${escapeHtml(title)}</title>
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
    
    @media only screen and (max-width: 600px) {
      .email-container { width: 100% !important; border-radius: 0 !important; border-left: none !important; border-right: none !important; }
      .content-padding { padding: 20px 16px !important; }
      .col-stack { display: block !important; width: 100% !important; box-sizing: border-box !important; }
      .col-stack-pad { padding-left: 0 !important; padding-top: 12px !important; border-left: none !important; border-top: 1px solid #f1f5f9 !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; color: #1e293b;">
  <!-- Preview Text (Shown in Email Client Previews) -->
  <div style="display: none; font-size: 1px; color: #f8fafc; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden;">
    ${escapeHtml(previewText || title)}
    &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
  </div>

  <!-- Background Canvas -->
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; padding: 28px 12px;">
    <tr>
      <td align="center">
        <!-- Main Container Card (Compact 560px max-width) -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="560" class="email-container" style="max-width: 560px; width: 100%; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.04), 0 2px 4px -2px rgba(0, 0, 0, 0.03);">
          
          <!-- Top Brand Header -->
          <tr>
            <td class="content-padding" style="padding: 24px 28px 18px 28px; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    <a href="${storeUrl}" target="_blank" style="text-decoration: none; display: inline-block;">
                      ${resolvedLogo ? `
                      <img src="${resolvedLogo}" alt="${escapeHtml(storeName)}" height="32" style="height: 32px; max-height: 36px; width: auto; display: block; border: 0;" />
                      ` : `
                      <span style="font-size: 20px; font-weight: 800; color: #16a34a; letter-spacing: -0.5px;">${escapeHtml(storeName)}</span>
                      `}
                    </a>
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    ${orderId ? `
                    <div style="font-size: 12px; font-family: monospace; font-weight: 700; color: #475569;">
                      #${escapeHtml(orderId)}
                    </div>` : ''}
                    ${badgeText ? `
                    <div style="margin-top: 4px;">
                      <span style="display: inline-block; padding: 3px 10px; background-color: ${badgeBg}; color: ${badgeColor}; border: 1px solid ${badgeBorder}; border-radius: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
                        ${escapeHtml(badgeText)}
                      </span>
                    </div>` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Email Content Area -->
          <tr>
            <td class="content-padding" style="padding: 24px 28px;">
              ${content}

              <!-- Primary Action CTA Button (if provided) -->
              ${ctaText && ctaUrl ? `
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top: 28px;">
                <tr>
                  <td align="center">
                    <a href="${ctaUrl}" target="_blank" style="display: inline-block; padding: 12px 28px; background-color: #16a34a; color: #ffffff; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 8px; text-align: center;">
                      ${escapeHtml(ctaText)} &rarr;
                    </a>
                  </td>
                </tr>
              </table>` : ''}
            </td>
          </tr>

          <!-- Minimal Clean Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 28px; text-align: center; border-top: 1px solid #f1f5f9;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center" style="font-size: 12px; color: #64748b; line-height: 1.5; padding-bottom: 8px;">
                    Need help? Reply directly to this email or visit our <a href="${storeUrl}" target="_blank" style="color: #16a34a; text-decoration: none; font-weight: 600;">Help Center</a>.
                  </td>
                </tr>
                <tr>
                  <td align="center" style="font-size: 11px; color: #94a3b8;">
                    &copy; ${currentYear} ${escapeHtml(storeName)}. All rights reserved.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Compact Horizontal Order Stepper
 */
function renderOrderStepper(activeStep = 'confirmed') {
  const steps = [
    { key: 'placed', label: 'Placed' },
    { key: 'packed', label: 'Packed' },
    { key: 'out_for_delivery', label: 'Out for Delivery' },
    { key: 'delivered', label: 'Delivered' },
  ];

  const stepOrder = {
    pending: 0,
    placed: 0,
    confirmed: 0,
    packed: 1,
    ready_for_dispatch: 1,
    out_for_delivery: 2,
    delivered: 3,
  };

  const currentIdx = stepOrder[activeStep] ?? 0;

  const stepItems = steps.map((s, idx) => {
    const isCompleted = idx < currentIdx;
    const isCurrent = idx === currentIdx;

    let dotColor = '#cbd5e1';
    let labelColor = '#94a3b8';
    let labelWeight = '500';

    if (isCompleted || isCurrent) {
      dotColor = '#16a34a';
      labelColor = '#0f172a';
      labelWeight = '700';
    }

    return `
      <td align="center" width="25%" style="vertical-align: top; padding: 0 2px;">
        <div style="width: 10px; height: 10px; border-radius: 50%; background-color: ${dotColor}; margin: 0 auto 6px auto;"></div>
        <div style="font-size: 11px; font-weight: ${labelWeight}; color: ${labelColor}; line-height: 1.2;">
          ${s.label}
        </div>
      </td>
    `;
  }).join('');

  return `
    <div style="margin: 20px 0 24px 0; padding: 14px 10px; background-color: #f8fafc; border-radius: 8px; border: 1px solid #f1f5f9;">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <tr>
          ${stepItems}
        </tr>
      </table>
    </div>
  `;
}

/**
 * Compact Order Receipt Summary (Items & Total)
 */
function renderOrderSummary(order) {
  if (!order) return '';

  const items = Array.isArray(order.items) ? order.items : [];
  const address = order.deliveryAddress || {};
  const formattedAddress = [
    address.name,
    address.addressLine1,
    address.addressLine2,
    address.city && address.pincode ? `${address.city} - ${address.pincode}` : address.city,
    address.mobile ? `Ph: ${address.mobile}` : null,
  ].filter(Boolean).join(', ');

  const itemsHtml = items.length > 0 ? items.map((item) => {
    const itemTotal = (item.price || 0) * (item.quantity || 1);
    const thumbnail = item.image || item.productInfo?.thumbnail;
    const imageUrl = thumbnail && thumbnail.startsWith('http')
      ? thumbnail
      : (thumbnail ? `${env.FRONTEND_URL || ''}${thumbnail}` : null);

    return `
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9; vertical-align: middle;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              ${imageUrl ? `
              <td width="36" style="vertical-align: middle; padding-right: 10px;">
                <img src="${imageUrl}" alt="${escapeHtml(item.name)}" width="36" height="36" style="border-radius: 6px; object-fit: cover; border: 1px solid #f1f5f9; display: block;" onerror="this.style.display='none';">
              </td>` : ''}
              <td style="vertical-align: middle;">
                <div style="font-size: 13px; font-weight: 600; color: #0f172a; line-height: 1.3;">
                  ${escapeHtml(item.name || 'Grocery Item')}
                </div>
                <div style="font-size: 11px; color: #64748b; margin-top: 2px;">
                  ${item.variantName ? `${escapeHtml(item.variantName)} &bull; ` : ''}Qty: ${item.quantity || 1} &times; ${formatCurrency(item.price)}
                </div>
              </td>
              <td align="right" style="vertical-align: middle; font-size: 13px; font-weight: 700; color: #0f172a;">
                ${formatCurrency(itemTotal)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    `;
  }).join('') : '';

  const discountAmount = (order.discount || 0) + (order.offerDiscount || 0) + (order.couponDiscount || 0);

  return `
    <!-- Items Table -->
    ${items.length > 0 ? `
    <div style="margin-top: 22px;">
      <div style="font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
        Items in your order (${items.length})
      </div>
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        ${itemsHtml}
      </table>
    </div>` : ''}

    <!-- Financial Calculation Summary -->
    <div style="margin-top: 14px; padding-top: 10px;">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        ${order.subtotal ? `
        <tr>
          <td style="font-size: 13px; color: #64748b; padding-bottom: 6px;">Subtotal</td>
          <td align="right" style="font-size: 13px; font-weight: 600; color: #334155; padding-bottom: 6px;">${formatCurrency(order.subtotal)}</td>
        </tr>` : ''}

        ${discountAmount > 0 ? `
        <tr>
          <td style="font-size: 13px; color: #16a34a; padding-bottom: 6px;">
            Discount / Savings ${order.couponCode ? `(${escapeHtml(order.couponCode)})` : ''}
          </td>
          <td align="right" style="font-size: 13px; font-weight: 700; color: #16a34a; padding-bottom: 6px;">-${formatCurrency(discountAmount)}</td>
        </tr>` : ''}

        <tr>
          <td style="font-size: 13px; color: #64748b; padding-bottom: 8px;">Delivery Fee</td>
          <td align="right" style="font-size: 13px; font-weight: 600; color: ${order.deliveryCharge > 0 ? '#334155' : '#16a34a'}; padding-bottom: 8px;">
            ${order.deliveryCharge > 0 ? formatCurrency(order.deliveryCharge) : 'FREE'}
          </td>
        </tr>

        <!-- Grand Total -->
        <tr>
          <td style="font-size: 15px; font-weight: 800; color: #0f172a; border-top: 1px solid #e2e8f0; padding-top: 10px;">Total</td>
          <td align="right" style="font-size: 16px; font-weight: 800; color: #0f172a; border-top: 1px solid #e2e8f0; padding-top: 10px;">
            ${formatCurrency(order.total)}
          </td>
        </tr>
      </table>
    </div>

    <!-- Delivery & Payment Information Strip -->
    <div style="margin-top: 20px; background-color: #f8fafc; border-radius: 8px; padding: 14px 16px; border: 1px solid #f1f5f9;">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <tr>
          <td class="col-stack" style="vertical-align: top; width: 50%; padding-right: 10px;">
            <div style="font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">
              Delivery Address
            </div>
            <div style="font-size: 12px; color: #334155; line-height: 1.4;">
              ${formattedAddress ? escapeHtml(formattedAddress) : 'Customer registered address'}
            </div>
            ${order.deliverySlot?.label ? `
            <div style="margin-top: 6px; font-size: 11px; color: #0f766e; font-weight: 600;">
              Slot: ${escapeHtml(order.deliverySlot.label)}
            </div>` : ''}
          </td>
          <td class="col-stack col-stack-pad" style="vertical-align: top; width: 50%; padding-left: 10px; border-left: 1px solid #e2e8f0;">
            <div style="font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">
              Payment Method
            </div>
            <div style="font-size: 12px; color: #334155; font-weight: 600;">
              ${escapeHtml((order.paymentMethod || 'Online').toUpperCase())}
            </div>
            <div style="margin-top: 4px; font-size: 11px; color: ${order.paymentStatus === 'completed' || order.paymentStatus === 'paid' ? '#16a34a' : '#b45309'}; font-weight: 700;">
              Status: ${escapeHtml((order.paymentStatus || 'Pending').toUpperCase())}
            </div>
          </td>
        </tr>
      </table>
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────
// Specific Email Template Builders
// ─────────────────────────────────────────────────────────────

/**
 * 1. Order Delivered Email
 */
function buildDeliveredEmail(order, options = {}) {
  const customerName = order.user?.name || order.deliveryAddress?.name || 'Customer';
  const orderId = order.orderId || order.id || 'N/A';
  const trackUrl = `${env.FRONTEND_URL || '#'}/orders/${order.id || order.orderId || ''}`;

  const content = `
    <div>
      <h1 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.3px;">
        Your order has been delivered
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
        Hi <strong>${escapeHtml(customerName)}</strong>, your order <strong>#${escapeHtml(orderId)}</strong> has been delivered. We hope you enjoy your fresh groceries!
      </p>
    </div>

    ${renderOrderStepper('delivered')}
    ${renderOrderSummary(order)}
  `;

  return wrapInLayout({
    title: `Delivered — Order #${orderId}`,
    previewText: `Your Order #${orderId} has been delivered. Thank you for shopping with GroceryHub!`,
    badgeText: 'Delivered',
    badgeBg: '#ecfdf5',
    badgeColor: '#047857',
    badgeBorder: '#a7f3d0',
    orderId,
    content,
    ctaText: 'View Order Details',
    ctaUrl: trackUrl,
    logoSrc: options.logoSrc,
  });
}

/**
 * 2. Order Confirmed Email
 */
function buildOrderConfirmationEmail(order, options = {}) {
  const customerName = order.user?.name || order.deliveryAddress?.name || 'Customer';
  const orderId = order.orderId || order.id || 'N/A';
  const trackUrl = `${env.FRONTEND_URL || '#'}/orders/${order.id || order.orderId || ''}`;

  const content = `
    <div>
      <h1 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.3px;">
        Thank you for your order!
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
        Hi <strong>${escapeHtml(customerName)}</strong>, we have received your order <strong>#${escapeHtml(orderId)}</strong> and are preparing your fresh items.
      </p>
    </div>

    ${renderOrderStepper('confirmed')}
    ${renderOrderSummary(order)}
  `;

  return wrapInLayout({
    title: `Order Confirmed #${orderId} — ${env.FROM_NAME || 'GroceryHub'}`,
    previewText: `Order #${orderId} confirmed! Total: ${formatCurrency(order.total)}.`,
    badgeText: 'Confirmed',
    badgeBg: '#eff6ff',
    badgeColor: '#1d4ed8',
    badgeBorder: '#bfdbfe',
    orderId,
    content,
    ctaText: 'Track Your Order',
    ctaUrl: trackUrl,
    logoSrc: options.logoSrc,
  });
}

/**
 * 3. Order Packed Email
 */
function buildOrderPackedEmail(order, options = {}) {
  const customerName = order.user?.name || order.deliveryAddress?.name || 'Customer';
  const orderId = order.orderId || order.id || 'N/A';
  const trackUrl = `${env.FRONTEND_URL || '#'}/orders/${order.id || order.orderId || ''}`;

  const content = `
    <div>
      <h1 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.3px;">
        Your order is packed
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
        Hi <strong>${escapeHtml(customerName)}</strong>, your items for Order <strong>#${escapeHtml(orderId)}</strong> are packed and getting ready for dispatch.
      </p>
    </div>

    ${renderOrderStepper('packed')}
    ${renderOrderSummary(order)}
  `;

  return wrapInLayout({
    title: `Your Order #${orderId} is Packed — ${env.FROM_NAME || 'GroceryHub'}`,
    previewText: `Order #${orderId} is packed and ready for delivery.`,
    badgeText: 'Packed',
    badgeBg: '#fffbeb',
    badgeColor: '#b45309',
    badgeBorder: '#fde68a',
    orderId,
    content,
    ctaText: 'Track Order',
    ctaUrl: trackUrl,
    logoSrc: options.logoSrc,
  });
}

/**
 * 4. Out For Delivery Email
 */
function buildOutForDeliveryEmail(order, options = {}) {
  const customerName = order.user?.name || order.deliveryAddress?.name || 'Customer';
  const orderId = order.orderId || order.id || 'N/A';
  const trackUrl = `${env.FRONTEND_URL || '#'}/orders/${order.id || order.orderId || ''}`;

  const content = `
    <div>
      <h1 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.3px;">
        Your order is out for delivery
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
        Hi <strong>${escapeHtml(customerName)}</strong>, our delivery partner is on the way with your Order <strong>#${escapeHtml(orderId)}</strong>.
      </p>
    </div>

    ${renderOrderStepper('out_for_delivery')}
    ${renderOrderSummary(order)}
  `;

  return wrapInLayout({
    title: `Out for Delivery — Order #${orderId}`,
    previewText: `Order #${orderId} is out for delivery!`,
    badgeText: 'Out For Delivery',
    badgeBg: '#eef2ff',
    badgeColor: '#4338ca',
    badgeBorder: '#c7d2fe',
    orderId,
    content,
    ctaText: 'Live Track Order',
    ctaUrl: trackUrl,
    logoSrc: options.logoSrc,
  });
}

/**
 * 5. Refund Processed Email
 */
function buildRefundProcessedEmail(order, options = {}) {
  const customerName = order.user?.name || order.deliveryAddress?.name || 'Customer';
  const orderId = order.orderId || order.id || 'N/A';
  const refundAmount = order.refundAmount || order.total || 0;
  const trackUrl = `${env.FRONTEND_URL || '#'}/orders/${order.id || order.orderId || ''}`;

  const content = `
    <div>
      <h1 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.3px;">
        Refund Processed
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
        Hi <strong>${escapeHtml(customerName)}</strong>, we have processed a refund of <strong style="color: #16a34a;">${formatCurrency(refundAmount)}</strong> for Order <strong>#${escapeHtml(orderId)}</strong>.
      </p>
      <div style="font-size: 12px; color: #64748b; margin-top: 6px;">
        The amount will reflect in your account within 3–5 business days depending on your bank.
      </div>
    </div>

    ${renderOrderSummary(order)}
  `;

  return wrapInLayout({
    title: `Refund Processed — Order #${orderId}`,
    previewText: `Refund of ${formatCurrency(refundAmount)} has been processed for Order #${orderId}.`,
    badgeText: 'Refunded',
    badgeBg: '#ecfdf5',
    badgeColor: '#047857',
    badgeBorder: '#a7f3d0',
    orderId,
    content,
    ctaText: 'View Details',
    ctaUrl: trackUrl,
    logoSrc: options.logoSrc,
  });
}

/**
 * 6. Status Correction / Revert Email
 */
function buildRevertStatusEmail(order, previousStatus, correctStatus, options = {}) {
  const customerName = order.user?.name || order.deliveryAddress?.name || 'Customer';
  const orderId = order.orderId || order.id || 'N/A';
  const trackUrl = `${env.FRONTEND_URL || '#'}/orders/${order.id || order.orderId || ''}`;

  const content = `
    <div>
      <h1 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.3px;">
        Order Status Update
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
        Hi <strong>${escapeHtml(customerName)}</strong>, please note that your Order <strong>#${escapeHtml(orderId)}</strong> is currently <strong>${escapeHtml(correctStatus)}</strong>.
      </p>
    </div>

    ${renderOrderSummary(order)}
  `;

  return wrapInLayout({
    title: `Update regarding Order #${orderId} — ${env.FROM_NAME || 'GroceryHub'}`,
    previewText: `Status update regarding Order #${orderId}. Current status: ${correctStatus}.`,
    badgeText: 'Status Update',
    badgeBg: '#f8fafc',
    badgeColor: '#334155',
    badgeBorder: '#e2e8f0',
    orderId,
    content,
    ctaText: 'Track Order',
    ctaUrl: trackUrl,
    logoSrc: options.logoSrc,
  });
}

/**
 * 7. Welcome Email
 */
function buildWelcomeEmail(user, options = {}) {
  const userName = user?.name || 'Shopper';
  const shopUrl = env.FRONTEND_URL || '#';

  const content = `
    <div>
      <h1 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.3px;">
        Welcome to ${escapeHtml(env.FROM_NAME || 'GroceryHub')}, ${escapeHtml(userName)}!
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
        Thank you for creating an account with us. You can now browse our fresh groceries and enjoy fast delivery directly to your door.
      </p>
    </div>
  `;

  return wrapInLayout({
    title: `Welcome to ${env.FROM_NAME || 'GroceryHub'}! 🛒`,
    previewText: `Welcome ${userName}! Start shopping fresh groceries at GroceryHub.`,
    badgeText: 'Welcome',
    badgeBg: '#ecfdf5',
    badgeColor: '#047857',
    badgeBorder: '#a7f3d0',
    content,
    ctaText: 'Start Shopping',
    ctaUrl: shopUrl,
    logoSrc: options.logoSrc,
  });
}

/**
 * 8. OTP Email
 */
function buildOTPEmail(otp, purpose, options = {}) {
  const purposeConfig = {
    verify_email: 'verify your email address',
    verify_mobile: 'verify your mobile number',
    verify_mobile_change: 'authorize your mobile update',
    verify_new_email: 'verify your new email address',
    verify_email_login: 'log in to your account',
    reset_password: 'reset your password',
  };

  const text = purposeConfig[purpose] || 'verify your identity';

  const content = `
    <div>
      <h1 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.3px;">
        Your Verification Code
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
        Use the following one-time passcode (OTP) to ${escapeHtml(text)}:
      </p>

      <div style="background-color: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1; padding: 18px 24px; text-align: center; margin: 18px 0;">
        <div style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #16a34a; font-family: monospace;">
          ${escapeHtml(otp)}
        </div>
        <div style="font-size: 12px; color: #64748b; margin-top: 8px;">
          Valid for 10 minutes. Do not share this code with anyone.
        </div>
      </div>
    </div>
  `;

  return wrapInLayout({
    title: `Your OTP Code — ${env.FROM_NAME || 'GroceryHub'}`,
    previewText: `Your verification code is ${otp}.`,
    badgeText: 'Security Code',
    badgeBg: '#eff6ff',
    badgeColor: '#1d4ed8',
    badgeBorder: '#bfdbfe',
    content,
    logoSrc: options.logoSrc,
  });
}

/**
 * 9. Password Reset Success Email
 */
function buildPasswordResetSuccessEmail(options = {}) {
  const loginUrl = `${env.FRONTEND_URL || '#'}/auth/login`;

  const content = `
    <div>
      <h1 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.3px;">
        Password Updated
      </h1>
      <p style="font-size: 14px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
        Your password has been successfully changed. If you did not make this request, please contact our support team immediately.
      </p>
    </div>
  `;

  return wrapInLayout({
    title: `Password Reset Successful — ${env.FROM_NAME || 'GroceryHub'}`,
    previewText: `Your password was successfully updated.`,
    badgeText: 'Security Alert',
    badgeBg: '#ecfdf5',
    badgeColor: '#047857',
    badgeBorder: '#a7f3d0',
    content,
    ctaText: 'Log In Now',
    ctaUrl: loginUrl,
    logoSrc: options.logoSrc,
  });
}

module.exports = {
  getLogoDataUri,
  wrapInLayout,
  renderOrderStepper,
  renderOrderSummary,
  buildDeliveredEmail,
  buildOrderConfirmationEmail,
  buildOrderPackedEmail,
  buildOutForDeliveryEmail,
  buildRefundProcessedEmail,
  buildRevertStatusEmail,
  buildWelcomeEmail,
  buildOTPEmail,
  buildPasswordResetSuccessEmail,
};
