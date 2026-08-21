import apiClient from "@/lib/apiClient";

const addressService = {
  async list() {
    return apiClient.get('/user/addresses');
  },

  async add(address) {
    return apiClient.post('/user/addresses', address);
  },

  async update(addressId, address) {
    return apiClient.put(`/user/addresses/${addressId}`, address);
  },

  async remove(addressId) {
    return apiClient.delete(`/user/addresses/${addressId}`);
  },
};

export default addressService;