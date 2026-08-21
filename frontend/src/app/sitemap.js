import apiClient from '@/lib/apiClient';

export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  try {
    // Fetch products
    const productsData = await apiClient.get('/products?limit=1000'); // limit might be needed for large catalogs
    const products = productsData.data || [];

    // Fetch categories
    const categoriesData = await apiClient.get('/categories');
    const categories = categoriesData.data || [];

    const productUrls = products.map((product) => ({
      url: `${baseUrl}/product/${product.slug || product.id}`,
      lastModified: new Date(product.updatedAt || new Date()).toISOString(),
      changeFrequency: 'daily',
      priority: 0.8,
    }));

    const categoryUrls = categories.map((category) => ({
      url: `${baseUrl}/category/${category.slug || category.id}`,
      lastModified: new Date(category.updatedAt || new Date()).toISOString(),
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

    const staticUrls = [
      {
        url: baseUrl,
        lastModified: new Date().toISOString(),
        changeFrequency: 'always',
        priority: 1.0,
      },
      {
        url: `${baseUrl}/shop`,
        lastModified: new Date().toISOString(),
        changeFrequency: 'daily',
        priority: 0.9,
      },
      {
        url: `${baseUrl}/categories`,
        lastModified: new Date().toISOString(),
        changeFrequency: 'weekly',
        priority: 0.8,
      },
      {
        url: `${baseUrl}/offers`,
        lastModified: new Date().toISOString(),
        changeFrequency: 'daily',
        priority: 0.8,
      }
    ];

    return [...staticUrls, ...categoryUrls, ...productUrls];
  } catch (error) {
    console.error('Error generating sitemap:', error);
    // Return minimal sitemap on error
    return [
      {
        url: baseUrl,
        lastModified: new Date().toISOString(),
        changeFrequency: 'always',
        priority: 1.0,
      }
    ];
  }
}
