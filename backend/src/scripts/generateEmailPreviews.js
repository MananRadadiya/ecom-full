const fs = require('fs');
const path = require('path');
const templates = require('../common/services/emailTemplates');

const mockOrder = {
  id: 101,
  orderId: 'GH20260831QNHSQ',
  status: 'delivered',
  subtotal: 580,
  discount: 50,
  offerDiscount: 30,
  couponDiscount: 0,
  couponCode: 'FRESH50',
  deliveryCharge: 0,
  total: 500,
  refundAmount: 500,
  paymentMethod: 'razorpay',
  paymentStatus: 'paid',
  deliveryAgent: 'Rajesh Kumar (+91 98765 43210)',
  deliverySlot: {
    label: 'Evening (5:00 PM - 8:00 PM)',
    startTime: '17:00',
    endTime: '20:00',
  },
  user: {
    name: 'Manan Radadiya',
    email: 'dhrumillp@gmail.com',
    mobile: '+91 9876543210',
  },
  deliveryAddress: {
    name: 'Manan Radadiya',
    mobile: '+91 9876543210',
    addressLine1: 'Flat 402, Green Heights Apartments',
    addressLine2: 'Near Central Park, SG Highway',
    city: 'Ahmedabad',
    state: 'Gujarat',
    pincode: '380054',
  },
  items: [
    {
      name: 'MDH Garam Masala',
      variantName: '100g Pack',
      quantity: 2,
      price: 120,
      image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=100&auto=format&fit=crop&q=80',
    },
    {
      name: 'Tata Salt Vaccum Evaporated',
      variantName: '1 kg Pouch',
      quantity: 1,
      price: 22,
      image: 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=100&auto=format&fit=crop&q=80',
    },
    {
      name: 'Everest Turmeric Powder',
      variantName: '100g Box',
      quantity: 1,
      price: 45,
      image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=100&auto=format&fit=crop&q=80',
    },
    {
      name: 'Haldiram\'s Aloo Bhujia',
      variantName: '200g Pack',
      quantity: 1,
      price: 55,
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=100&auto=format&fit=crop&q=80',
    },
    {
      name: 'Lay\'s Classic Salted Potato Chips',
      variantName: '50g Pack',
      quantity: 1,
      price: 20,
      image: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=100&auto=format&fit=crop&q=80',
    }
  ],
};

const mockUser = {
  name: 'Manan Radadiya',
  email: 'manan@example.com',
};

const outputDir = path.resolve(__dirname, '../../email_previews');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const previewLogo = templates.getLogoDataUri();
const previews = [
  { file: '1_order_delivered.html', html: templates.buildDeliveredEmail(mockOrder, { logoSrc: previewLogo }) },
  { file: '2_order_confirmation.html', html: templates.buildOrderConfirmationEmail(mockOrder, { logoSrc: previewLogo }) },
  { file: '3_order_packed.html', html: templates.buildOrderPackedEmail(mockOrder, { logoSrc: previewLogo }) },
  { file: '4_order_out_for_delivery.html', html: templates.buildOutForDeliveryEmail(mockOrder, { logoSrc: previewLogo }) },
  { file: '5_order_refund.html', html: templates.buildRefundProcessedEmail(mockOrder, { logoSrc: previewLogo }) },
  { file: '6_order_revert.html', html: templates.buildRevertStatusEmail(mockOrder, 'Delivered', 'Out for Delivery', { logoSrc: previewLogo }) },
  { file: '7_welcome.html', html: templates.buildWelcomeEmail(mockUser, { logoSrc: previewLogo }) },
  { file: '8_otp.html', html: templates.buildOTPEmail('849201', 'verify_email', { logoSrc: previewLogo }) },
  { file: '9_password_reset.html', html: templates.buildPasswordResetSuccessEmail({ logoSrc: previewLogo }) },
];

for (const p of previews) {
  fs.writeFileSync(path.join(outputDir, p.file), p.html);
  console.log(`Generated: ${p.file}`);
}

console.log('All email previews generated successfully in backend/email_previews/');
