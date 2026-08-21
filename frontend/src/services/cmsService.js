import apiClient from '@/lib/apiClient';

const cmsService = {
  /**
   * Get public CMS page by slug
   * @param {string} slug 
   */
  async getBySlug(slug) {
    return apiClient.get(`/cms/public/${slug}`);
  },
};

export default cmsService;
