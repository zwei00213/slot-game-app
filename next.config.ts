import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  turbopack: {},
  allowedDevOrigins: [
    '192.168.8.111',
    '192.168.8.111:3000',
    'localhost',
    'localhost:3000',
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;