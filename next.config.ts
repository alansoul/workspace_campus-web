import type { NextConfig } from "next";

const internalApiUrl = (
  process.env.INTERNAL_API_URL ||
  'https://workspace-campus-api-s0d3.onrender.com/api'
).replace(/\/+$/, '');
const backendOrigin = new URL(internalApiUrl).origin;
const backendWsOrigin = backendOrigin
  .replace(/^https:/, 'wss:')
  .replace(/^http:/, 'ws:');

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://*.sentry.io https://checkout.razorpay.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  `img-src 'self' data: blob: https://images.unsplash.com ${backendOrigin} https://lh3.googleusercontent.com https://cdn.razorpay.com https://res.cloudinary.com https://*.r2.dev`,
  `connect-src 'self' ${backendOrigin} ${backendWsOrigin} https://challenges.cloudflare.com wss://northstar-workspace-1d4bpd9g.livekit.cloud https://*.livekit.cloud https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://api.razorpay.com https://lumberjack.razorpay.com https://res.cloudinary.com https://*.r2.dev https://ipwho.is https://ipapi.co http://localhost:4000 ws://localhost:4000`,
  "frame-src 'self' blob: https://res.cloudinary.com https://*.r2.dev https://challenges.cloudflare.com https://api.razorpay.com https://checkout.razorpay.com",
  `media-src 'self' blob: ${backendOrigin} https://res.cloudinary.com https://*.r2.dev`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: contentSecurityPolicy,
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), display-capture=(self), geolocation=(self)',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination:
          process.env.NODE_ENV === 'production'
            ? `${internalApiUrl}/:path*`
            : 'http://localhost:4000/api/:path*',
      },
    ];
  },
  images: {
    dangerouslyAllowSVG: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

export default nextConfig;
