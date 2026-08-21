export default function robots() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:5173';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin/',
        '/cart/',
        '/checkout/',
        '/api/',
        '/profile/',
        '/orders/',
        '/wishlist/'
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
