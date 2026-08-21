import apiClient from '@/lib/apiClient';

const bannerService = {
  /**
   * Get active banners for the storefront.
   * @param {string} type - 'homepage' | 'category' | 'offer' | 'popup'
   */
  async getActive(type = 'homepage') {
    return apiClient.get('/banners', { type, activeOnly: true });
  },
};

export default bannerService;
