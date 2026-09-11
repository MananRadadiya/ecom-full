import apiClient from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/constants';

const orderService = {
  async getOrders(params = {}) {
    return apiClient.get(API_ENDPOINTS.ORDERS, params);
  },

  async getOrderById(id) {
    return apiClient.get(API_ENDPOINTS.ORDER_BY_ID(id));
  },

  async createOrder(data) {
    return apiClient.post(API_ENDPOINTS.CREATE_ORDER, data);
  },

  async cancelOrder(id, reason) {
    return apiClient.patch(API_ENDPOINTS.CANCEL_ORDER(id), { reason });
  },

  // Payment: create a Razorpay order for an existing order
  async createPaymentOrder(orderId) {
    return apiClient.post(`/orders/${orderId}/payment`);
  },

  // Payment: verify a completed Razorpay payment
  async verifyPayment(payload) {
    return apiClient.post('/orders/payment/verify', payload);
  },

  // Payment: switch an unpaid online order to Cash on Delivery
  async switchToCOD(orderId) {
    return apiClient.post(`/orders/${orderId}/payment/switch-cod`);
  },
};

export default orderService;