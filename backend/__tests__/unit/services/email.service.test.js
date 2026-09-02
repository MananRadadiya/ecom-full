/**
 * Unit tests for Email Service
 *
 * Covers: template rendering, successful send, nodemailer failure handling,
 * and the fire-and-forget behaviour (errors never bubble to callers).
 *
 * Nodemailer's createTransport is mocked so no real SMTP connection is made.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.SMTP_HOST = 'smtp.example.com';
process.env.SMTP_PORT = '587';
process.env.SMTP_USER = 'test@example.com';
process.env.SMTP_PASS = 'test_password';
process.env.FRONTEND_URL = 'http://localhost:3000';

// ─── Mock nodemailer before loading emailService ─────────────────────────

const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test_msg_id' });
jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({
    sendMail: mockSendMail,
    verify: jest.fn().mockResolvedValue(true),
  })),
}));

jest.mock('../../../src/common/config/db.config', () => ({
  query: jest.fn(),
  getConnection: jest.fn(),
  testConnection: jest.fn(),
}));

const emailService = require('../../../src/common/services/email.service');

// ─── Mock data ────────────────────────────────────────────────────────────

const mockOrder = {
  orderId: 'GH-20260901-001',
  total: 450,
  items: [
    { name: 'Fresh Milk 1L', quantity: 2, price: 60 },
    { name: 'Brown Bread',   quantity: 1, price: 45 },
  ],
  deliveryAddress: {
    name: 'Manan Radadiya',
    addressLine1: '12 MG Road',
    city: 'Ahmedabad',
    state: 'Gujarat',
    pincode: '380001',
  },
  paymentMethod: 'cod',
  deliverySlot: { label: 'Morning (7–11 AM)' },
};

const mockUser = {
  name: 'Manan Radadiya',
  email: 'manan@example.com',
};

// ───────────────────────────────────────────────────────────────────────────

describe('EmailService', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── sendWelcome ─────────────────────────────────────────────────────────

  describe('sendWelcome', () => {
    it('should call sendMail with correct recipient', async () => {
      await emailService.sendWelcome(mockUser);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({ to: mockUser.email })
      );
    });

    it('should not throw even when sendMail rejects', async () => {
      mockSendMail.mockRejectedValueOnce(new Error('SMTP refused'));

      // Should silently swallow the error
      await expect(emailService.sendWelcome(mockUser)).resolves.not.toThrow();
    });

    it('should include user name in the email body', async () => {
      await emailService.sendWelcome(mockUser);

      const call = mockSendMail.mock.calls[0][0];
      const body = call.html || call.text || '';
      expect(body).toContain(mockUser.name);
    });
  });

  // ─── sendOTP ─────────────────────────────────────────────────────────────

  describe('sendOTP', () => {
    it('should include OTP in the email content', async () => {
      await emailService.sendOTP(mockUser, '481623');

      const call = mockSendMail.mock.calls[0][0];
      const body = call.html || call.text || '';
      expect(body).toContain('481623');
    });

    it('should send to correct email address', async () => {
      await emailService.sendOTP(mockUser, '123456');

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({ to: expect.objectContaining({ email: mockUser.email }) })
      );
    });

    it('should not throw on transport failure', async () => {
      mockSendMail.mockRejectedValueOnce(new Error('Connection timeout'));

      await expect(emailService.sendOTP(mockUser, '999999')).resolves.not.toThrow();
    });
  });

  // ─── sendOrderConfirmation ────────────────────────────────────────────────

  describe('sendOrderConfirmation', () => {
    it('should include order ID in confirmation email', async () => {
      await emailService.sendOrderConfirmation(mockUser, mockOrder);

      const call = mockSendMail.mock.calls[0][0];
      const body = call.html || call.text || '';
      expect(body).toContain(mockOrder.orderId);
    });

    it('should include total amount in confirmation email', async () => {
      await emailService.sendOrderConfirmation(mockUser, mockOrder);

      const call = mockSendMail.mock.calls[0][0];
      const body = call.html || call.text || '';
      expect(body).toContain(String(mockOrder.total));
    });

    it('should send to the user email', async () => {
      await emailService.sendOrderConfirmation(mockUser, mockOrder);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({ to: expect.objectContaining({ email: mockUser.email }) })
      );
    });

    it('should include hosted logo image reference and no attachment chip', async () => {
      await emailService.sendOrderConfirmation(mockUser, mockOrder);

      const call = mockSendMail.mock.calls[0][0];
      const body = call.html || call.text || '';
      expect(body).toContain('src="https://res.cloudinary.com/');
      expect(call.attachments).toBeUndefined();
    });

    it('should not throw on SMTP failure', async () => {
      mockSendMail.mockRejectedValueOnce(new Error('SMTP down'));

      await expect(
        emailService.sendOrderConfirmation(mockUser, mockOrder)
      ).resolves.not.toThrow();
    });
  });

  // ─── sendOrderPacked ─────────────────────────────────────────────────────

  describe('sendOrderPacked', () => {
    it('should call sendMail when order is packed', async () => {
      await emailService.sendOrderPacked(mockUser, mockOrder);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
    });

    it('should not throw on failure', async () => {
      mockSendMail.mockRejectedValueOnce(new Error('Send failed'));

      await expect(
        emailService.sendOrderPacked(mockUser, mockOrder)
      ).resolves.not.toThrow();
    });
  });

  // ─── sendOutForDelivery ───────────────────────────────────────────────────

  describe('sendOutForDelivery', () => {
    it('should call sendMail when order is out for delivery', async () => {
      await emailService.sendOutForDelivery(mockUser, mockOrder);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
    });
  });

  // ─── sendDelivered ────────────────────────────────────────────────────────

  describe('sendDelivered', () => {
    it('should call sendMail when order is delivered', async () => {
      await emailService.sendDelivered(mockUser, mockOrder);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
    });
  });

  // ─── sendRefundProcessed ──────────────────────────────────────────────────

  describe('sendRefundProcessed', () => {
    it('should include refund amount in the email', async () => {
      await emailService.sendRefundProcessed(mockUser, { ...mockOrder, refundAmount: 200 });

      const call = mockSendMail.mock.calls[0][0];
      const body = call.html || call.text || '';
      expect(body).toContain('200');
    });

    it('should not throw on failure', async () => {
      mockSendMail.mockRejectedValueOnce(new Error('SMTP timeout'));

      await expect(
        emailService.sendRefundProcessed(mockUser, mockOrder)
      ).resolves.not.toThrow();
    });
  });

  // ─── sendPasswordResetSuccess ─────────────────────────────────────────────

  describe('sendPasswordResetSuccess', () => {
    it('should call sendMail for password reset confirmation', async () => {
      await emailService.sendPasswordResetSuccess(mockUser);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({ to: expect.objectContaining({ email: mockUser.email }) })
      );
    });
  });

  // ─── Fire-and-forget behaviour ────────────────────────────────────────────

  describe('fire-and-forget behaviour', () => {
    it('should never propagate SMTP errors to the caller', async () => {
      const networkError = new Error('Network unreachable');
      mockSendMail.mockRejectedValue(networkError);

      // None of these should throw
      await expect(emailService.sendWelcome(mockUser)).resolves.not.toThrow();
      await expect(emailService.sendOTP(mockUser, '000000')).resolves.not.toThrow();
      await expect(emailService.sendOrderConfirmation(mockUser, mockOrder)).resolves.not.toThrow();
      await expect(emailService.sendOrderPacked(mockUser, mockOrder)).resolves.not.toThrow();
      await expect(emailService.sendOutForDelivery(mockUser, mockOrder)).resolves.not.toThrow();
      await expect(emailService.sendDelivered(mockUser, mockOrder)).resolves.not.toThrow();
      await expect(emailService.sendRefundProcessed(mockUser, mockOrder)).resolves.not.toThrow();
    });
  });

  // ─── Argument validation ──────────────────────────────────────────────────

  describe('missing arguments', () => {
    it('should handle sendOTP without crashing when user has no email', async () => {
      await expect(
        emailService.sendOTP({ name: 'No Email User' }, '123456')
      ).resolves.not.toThrow();
    });
  });
});
