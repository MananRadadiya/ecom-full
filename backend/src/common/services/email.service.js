const nodemailer = require('nodemailer');
const env = require('../config/env.config');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initTransporter();
  }

  initTransporter() {
    if (env.SMTP_USER && env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
    } else {
      console.log('⚠️ Email service: SMTP credentials not configured. Emails will be logged to console.');
    }
  }

  async send({ to, subject, html }) {
    const mailOptions = {
      from: `"${env.FROM_NAME}" <${env.FROM_EMAIL}>`,
      to,
      subject,
      html,
    };

    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail(mailOptions);
        console.log(`📧 Email sent to ${to}: ${info.messageId}`);
        return info;
      } catch (error) {
        console.error(`❌ Email send failed to ${to}:`, error.message);
        // Don't throw — email failure shouldn't break the flow
        return null;
      }
    } else {
      // Dev mode: log to console
      console.log(`📧 [DEV] Email to: ${to}`);
      console.log(`   Subject: ${subject}`);
      return { messageId: 'dev-mode' };
    }
  }

  // ──────── Email Templates ────────────────────────────

  async sendWelcome(user) {
    return this.send({
      to: user.email,
      subject: `Welcome to ${env.FROM_NAME}! 🛒`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#16a34a;">🛒 ${env.FROM_NAME}</h2>
          <h3>Welcome, ${user.name}! 🎉</h3>
          <p>
            Thank you for creating an account with us. You can now browse our wide range of
            fresh groceries, place orders, and enjoy fast delivery.
          </p>
          <p>
            <a href="${env.CLIENT_URL || '#'}" style="display:inline-block;padding:10px 18px;background:#16a34a;color:#fff;text-decoration:none;border-radius:6px;">Start Shopping →</a>
          </p>
          <p style="color:#64748b;font-size:13px;">
            If you have any questions, reply to this email or contact our support team.
          </p>
        </div>`,
    });
  }

  async sendOTP(email, otp, purpose) {
    const purposeText = {
      verify_email: 'verify your email address',
      verify_mobile: 'verify your mobile number',
      reset_password: 'reset your password',
      verify_new_email: 'verify your new email address',
    };

    if (!this.transporter) {
      console.log(`\n================================`);
      console.log(`🔑 DEV MODE: OTP for ${email} is: [ ${otp} ]`);
      console.log(`================================\n`);
    }

    return this.send({
      to: email,
      subject: `Your OTP Code — ${env.FROM_NAME}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#16a34a;">🛒 ${env.FROM_NAME}</h2>
          <h3>Your Verification Code</h3>
          <p>Use this OTP to ${purposeText[purpose] || 'verify your identity'}:</p>
          <div style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#16a34a;margin:16px 0;">
            ${otp}
          </div>
          <p style="color:#64748b;font-size:13px;">
            This code expires in 10 minutes. Do not share it with anyone.
          </p>
        </div>`,
    });
  }

  async sendPasswordResetSuccess(email) {
    return this.send({
      to: email,
      subject: `Password Reset Successful — ${env.FROM_NAME}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#16a34a;">🛒 ${env.FROM_NAME}</h2>
          <h3>Password Changed Successfully ✅</h3>
          <p>
            Your password has been successfully updated. If you did not make this change,
            please contact our support team immediately.
          </p>
          <p>
            <a href="${env.CLIENT_URL || '#'}" style="display:inline-block;padding:10px 18px;background:#16a34a;color:#fff;text-decoration:none;border-radius:6px;">Log In Now →</a>
          </p>
        </div>`,
    });
  }

  async sendOrderConfirmation(email, order) {
    return this.send({
      to: email,
      subject: `Order Confirmed #${order.orderId} — ${env.FROM_NAME}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#16a34a;">🛒 ${env.FROM_NAME}</h2>
          <h3>Order Confirmed! 🎉</h3>
          <p>Order ID: <strong>#${order.orderId}</strong></p>
          <p>Total: <strong>₹${order.total}</strong></p>
          <p>
            We've received your order and it's being processed. You'll receive updates as your order progresses.
          </p>
          <p>
            <a href="${env.CLIENT_URL || '#'}" style="display:inline-block;padding:10px 18px;background:#16a34a;color:#fff;text-decoration:none;border-radius:6px;">Track Order →</a>
          </p>
        </div>`,
    });
  }

  // ──────── Order Lifecycle Templates ────────────────────

  async sendOrderPacked(email, order) {
    if (!email) return null;
    return this.send({
      to: email,
      subject: `Your Order #${order.orderId} is Packed 📦 — ${env.FROM_NAME}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#16a34a;">🛒 ${env.FROM_NAME}</h2>
          <h3>Your order is packed! 📦</h3>
          <p>Order ID: <strong>#${order.orderId}</strong></p>
          <p>Good news — your items are packed and getting ready to leave our store. We'll let you know the moment it's out for delivery.</p>
          <p style="color:#64748b;font-size:13px;">Thank you for shopping with ${env.FROM_NAME}.</p>
        </div>`,
    });
  }

  async sendOutForDelivery(email, order) {
    if (!email) return null;
    return this.send({
      to: email,
      subject: `Out for Delivery 🚚 — Order #${order.orderId}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#16a34a;">🛒 ${env.FROM_NAME}</h2>
          <h3>Your order is on the way! 🚚</h3>
          <p>Order ID: <strong>#${order.orderId}</strong></p>
          <p>Your order has left our store and is out for delivery. Please keep your phone reachable so our delivery partner can find you.</p>
          <p style="color:#64748b;font-size:13px;">Thank you for shopping with ${env.FROM_NAME}.</p>
        </div>`,
    });
  }

  async sendDelivered(email, order) {
    if (!email) return null;
    return this.send({
      to: email,
      subject: `Delivered ✅ — Order #${order.orderId}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#16a34a;">🛒 ${env.FROM_NAME}</h2>
          <h3>Your order has been delivered ✅</h3>
          <p>Order ID: <strong>#${order.orderId}</strong></p>
          <p>We hope everything arrived fresh and in great shape. If anything's off, just reply to this email and we'll sort it out.</p>
          <p style="color:#64748b;font-size:13px;">Thank you for shopping with ${env.FROM_NAME}.</p>
        </div>`,
    });
  }

  async sendRefundProcessed(email, order) {
    if (!email) return null;
    return this.send({
      to: email,
      subject: `Refund Processed 💸 — Order #${order.orderId}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#16a34a;">🛒 ${env.FROM_NAME}</h2>
          <h3>Your refund has been processed 💸</h3>
          <p>Order ID: <strong>#${order.orderId}</strong></p>
          <p>Refund amount: <strong>₹${order.refundAmount}</strong></p>
          <p>The amount will reflect in your original payment method within 5-7 business days, depending on your bank.</p>
          <p style="color:#64748b;font-size:13px;">Thank you for your patience — ${env.FROM_NAME}.</p>
        </div>`,
    });
  }

  async sendRevertStatus(email, order, previousStatus, correctStatus) {
    if (!email) return null;
    return this.send({
      to: email,
      subject: `Correction: Update regarding your Order #${order.orderId} — ${env.FROM_NAME}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#16a34a;">🛒 ${env.FROM_NAME}</h2>
          <h3>Oops! Minor correction to your order status</h3>
          <p>Order ID: <strong>#${order.orderId}</strong></p>
          <p>Sorry about that! Your order was accidentally marked as "<strong>${previousStatus}</strong>".</p>
          <p>It is currently "<strong>${correctStatus}</strong>". We are working on it and it will be processed soon.</p>
          <p style="color:#64748b;font-size:13px;">Thank you for understanding — ${env.FROM_NAME}.</p>
        </div>`,
    });
  }
}

module.exports = new EmailService();