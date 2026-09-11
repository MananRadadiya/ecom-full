/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Allow dev server access from local network devices (mobile, tablets, etc.)
  allowedDevOrigins: [
    'localhost',
    'localhost:3000',
    '127.0.0.1',
    '127.0.0.1:3000',
    '192.168.1.11',
    '192.168.1.11:3000',
    '192.168.1.12',
    '192.168.1.12:3000',
    '192.168.1.14',
    '192.168.1.14:3000',
  ],
  // Disable automatic link prefetching globally to prevent GET request spam
  // in development from carousels and auto-scrolling sliders.
  // Links will still prefetch on-demand when hovered by the user.
  experimental: {
    optimisticClientCache: false,
  },
  // Proxy API calls to the backend — needed so production builds work
  // when accessed from other devices on the local network.
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: 'http://localhost:5000/api/v1/:path*',
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com', // Cloudinary (since I noticed cloudinary.service.js in your backend)
      },
    ],
  },
};

export default nextConfig;
