const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');
const env = require('../config/env.config');
const templates = require('./emailTemplates');

class EmailService {
  constructor() {
    this.transporter = null;
    this.logoPath = path.resolve(__dirname, '../../assets/logo.png');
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

  /**
   * Helper to normalize recipient address string from either a string or user object.
   */
  _extractRecipient(target) {
    if (!target) return null;
    if (typeof target === 'string') return target.trim();
    if (typeof target === 'object' && target.email) return target.email.trim();
    return null;
  }

  /**
   * Helper to enrich order with user info if available from recipient parameter.
   */
  _enrichOrder(order, recipient) {
    const enriched = { ...(order || {}) };
    if (!enriched.user && typeof recipient === 'object') {
      enriched.user = recipient;
    }
    return enriched;
  }

  async send({ to, subject, html, attachments = [] }) {
    const recipientStr = this._extractRecipient(to);
    if (!recipientStr && (!to || (typeof to === 'object' && !to.email))) {
      return null;
    }

    const mailOptions = {
      from: `"${env.FROM_NAME || 'GroceryHub'}" <${env.FROM_EMAIL || 'noreply@groceryhub.com'}>`,
      to,
      subject,
      html,
      attachments: attachments && attachments.length > 0 ? attachments : undefined,
    };

    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail(mailOptions);
        console.log(`📧 Email sent to ${recipientStr || to}: ${info.messageId}`);
        return info;
      } catch (error) {
        console.error(`❌ Email send failed to ${recipientStr || to}:`, error.message);
        // Don't throw — email failure shouldn't break business logic
        return null;
      }
    } else {
      // Dev mode: log to console
      console.log(`📧 [DEV] Email to: ${recipientStr || to}`);
      console.log(`   Subject: ${subject}`);
      return { messageId: 'dev-mode' };
    }
  }

  // ──────── Email Templates ────────────────────────────

  async sendWelcome(user) {
    if (!user) return null;
    const recipientStr = this._extractRecipient(user);
    const to = typeof user === 'object' && user.email ? user.email : user;
    const userObj = typeof user === 'object' ? user : { email: recipientStr };
    const html = templates.buildWelcomeEmail(userObj);

    return this.send({
      to,
      subject: `Welcome to ${env.FROM_NAME || 'GroceryHub'}! 🛒`,
      html,
    });
  }

  async sendOTP(emailOrUser, otp, purpose) {
    const recipientStr = this._extractRecipient(emailOrUser);
    if (!recipientStr && typeof emailOrUser !== 'object') return null;

    if (!this.transporter && recipientStr) {
      console.log(`\n================================`);
      console.log(`🔑 DEV MODE: OTP for ${recipientStr} is: [ ${otp} ]`);
      console.log(`================================\n`);
    }

    const html = templates.buildOTPEmail(otp, purpose);

    return this.send({
      to: emailOrUser,
      subject: `Your OTP Code — ${env.FROM_NAME || 'GroceryHub'}`,
      html,
    });
  }

  async sendPasswordResetSuccess(emailOrUser) {
    if (!emailOrUser) return null;
    const html = templates.buildPasswordResetSuccessEmail();

    return this.send({
      to: emailOrUser,
      subject: `Password Reset Successful — ${env.FROM_NAME || 'GroceryHub'}`,
      html,
    });
  }

  async sendOrderConfirmation(emailOrUser, order) {
    if (!emailOrUser) return null;
    const enrichedOrder = this._enrichOrder(order, emailOrUser);
    const orderId = enrichedOrder.orderId || enrichedOrder.id || '';
    const html = templates.buildOrderConfirmationEmail(enrichedOrder);

    return this.send({
      to: emailOrUser,
      subject: `Order Confirmed #${orderId} — ${env.FROM_NAME || 'GroceryHub'}`,
      html,
    });
  }

  // ──────── Order Lifecycle Templates ────────────────────

  async sendOrderPacked(emailOrUser, order) {
    if (!emailOrUser) return null;
    const enrichedOrder = this._enrichOrder(order, emailOrUser);
    const orderId = enrichedOrder.orderId || enrichedOrder.id || '';
    const html = templates.buildOrderPackedEmail(enrichedOrder);

    return this.send({
      to: emailOrUser,
      subject: `Your Order #${orderId} is Packed 📦 — ${env.FROM_NAME || 'GroceryHub'}`,
      html,
    });
  }

  async sendOutForDelivery(emailOrUser, order) {
    if (!emailOrUser) return null;
    const enrichedOrder = this._enrichOrder(order, emailOrUser);
    const orderId = enrichedOrder.orderId || enrichedOrder.id || '';
    const html = templates.buildOutForDeliveryEmail(enrichedOrder);

    return this.send({
      to: emailOrUser,
      subject: `Out for Delivery 🚚 — Order #${orderId}`,
      html,
    });
  }

  async sendDelivered(emailOrUser, order) {
    if (!emailOrUser) return null;
    const enrichedOrder = this._enrichOrder(order, emailOrUser);
    const orderId = enrichedOrder.orderId || enrichedOrder.id || '';
    const html = templates.buildDeliveredEmail(enrichedOrder);

    return this.send({
      to: emailOrUser,
      subject: `Delivered ✅ — Order #${orderId}`,
      html,
    });
  }

  async sendRefundProcessed(emailOrUser, order) {
    if (!emailOrUser) return null;
    const enrichedOrder = this._enrichOrder(order, emailOrUser);
    const orderId = enrichedOrder.orderId || enrichedOrder.id || '';
    const html = templates.buildRefundProcessedEmail(enrichedOrder);

    return this.send({
      to: emailOrUser,
      subject: `Refund Processed 💸 — Order #${orderId}`,
      html,
    });
  }

  async sendRevertStatus(emailOrUser, order, previousStatus, correctStatus) {
    if (!emailOrUser) return null;
    const enrichedOrder = this._enrichOrder(order, emailOrUser);
    const orderId = enrichedOrder.orderId || enrichedOrder.id || '';
    const html = templates.buildRevertStatusEmail(enrichedOrder, previousStatus, correctStatus);

    return this.send({
      to: emailOrUser,
      subject: `Correction: Update regarding your Order #${orderId} — ${env.FROM_NAME || 'GroceryHub'}`,
      html,
    });
  }
}

module.exports = new EmailService();