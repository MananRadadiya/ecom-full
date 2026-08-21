import apiClient from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/constants';

const productService = {
  /** Get paginated product listing with filters/sort */
  async getAll(params = {}) {
    return apiClient.get(API_ENDPOINTS.PRODUCTS, params);
  },

  /** Get single product by slug — returns full product with variants, images, reviews */
  async getBySlug(slug) {
    return apiClient.get(API_ENDPOINTS.PRODUCT_BY_SLUG(slug));
  },

  /** Featured products (homepage hero section) */
  async getFeatured(params = {}) {
    return apiClient.get(API_ENDPOINTS.FEATURED_PRODUCTS, params);
  },

  /** Best sellers sorted by review count */
  async getBestSellers(params = {}) {
    return apiClient.get(API_ENDPOINTS.BEST_SELLERS, params);
  },

  /** New arrivals sorted by creation date */
  async getNewArrivals(params = {}) {
    return apiClient.get(API_ENDPOINTS.NEW_ARRIVALS, params);
  },

  /** Seasonal products */
  async getSeasonal(params = {}) {
    return apiClient.get(API_ENDPOINTS.SEASONAL, params);
  },

  /** Related products for a given product slug */
  async getRelated(slug) {
    return apiClient.get(API_ENDPOINTS.PRODUCT_RELATED(slug));
  },

  /** Frequently bought together for a given product slug */
  async getFrequentlyBoughtTogether(slug) {
    return apiClient.get(API_ENDPOINTS.PRODUCT_FBT(slug));
  },

  /** All active categories */
  async getCategories() {
    return apiClient.get(API_ENDPOINTS.CATEGORIES);
  },

  /** Get subcategories for a category */
  async getSubCategories(categoryId) {
    return apiClient.get(`/categories/${categoryId}/subcategories`);
  },

  /** All active brands */
  async getBrands() {
    return apiClient.get(API_ENDPOINTS.BRANDS);
  },

  /** Reviews for a product */
  async getReviews(productId, params = {}) {
    return apiClient.get(API_ENDPOINTS.PRODUCT_REVIEWS(productId), params);
  },

  /** Submit a new review */
  async submitReview(data) {
    return apiClient.post(API_ENDPOINTS.REVIEWS, data);
  },

  /** Get products by category slug */
  async getByCategory(categorySlug, params = {}) {
    return apiClient.get(API_ENDPOINTS.PRODUCTS, { ...params, category: categorySlug });
  },

  /** Get products by brand slug */
  async getByBrand(brandSlug, params = {}) {
    return apiClient.get(API_ENDPOINTS.PRODUCTS, { ...params, brand: brandSlug });
  },
};

export default productService;