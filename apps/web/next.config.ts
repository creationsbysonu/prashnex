import type { NextConfig } from "next";

// In production the API is a sibling service of this app in one Vercel project (see the root
// vercel.json), so /api/v1 is routed by Vercel and never reaches Next. This rewrite exists only
// so `next dev` can talk to a locally running API.
const apiInternalUrl = process.env.API_INTERNAL_URL;
const isProd = process.env.NODE_ENV === "production";

// Next's development runtime evaluates code with `eval` for fast refresh, so the strict CSP is
// relaxed there only. The production policy keeps `unsafe-eval` out.
const scriptSrc = `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`;

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "img-src 'self' data: blob: https:",
      scriptSrc,
      "script-src-attr 'none'",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      "connect-src 'self' https:",
      // Study notes are PDFs served from public Supabase Storage.
      "frame-src 'self' https:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      // Donation forms post to the local payment gateways from the browser.
      "form-action 'self' https://rc-epay.esewa.com.np https://epay.esewa.com.np https://uat.connectips.com https://login.connectips.com",
      "object-src 'none'",
      "manifest-src 'self'",
      "worker-src 'self'",
      ...(isProd ? ["upgrade-insecure-requests"] : []),
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@prashnex/ui"],
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  experimental: {
    optimizePackageImports: ["@prashnex/ui"],
  },
  async rewrites() {
    if (!apiInternalUrl) {
      return [];
    }
    return [
      {
        source: "/api/v1/:path*",
        destination: `${apiInternalUrl}/api/v1/:path*`,
      },
    ];
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
      {
        source: "/.well-known/security.txt",
        headers: [{ key: "Content-Type", value: "text/plain; charset=utf-8" }],
      },
    ];
  },
};

export default nextConfig;
