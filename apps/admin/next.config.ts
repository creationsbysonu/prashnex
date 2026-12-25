import type { NextConfig } from "next";

// The admin console is served at /admin by the single Vercel project (see the root
// vercel.json). `basePath` keeps its routes and assets under that prefix, and in production the
// API is a sibling service on the same origin, so the browser reaches it at /api/v1 with no proxy.
//
// There is deliberately no /api/v1 rewrite here: Next.js prefixes `basePath` onto rewrite sources,
// so a source of "/api/v1/:path*" would only ever match "/admin/api/v1/:path*". For local
// development, set NEXT_PUBLIC_API_ORIGIN (see src/lib/api.ts) to talk to the API directly.

const isProd = process.env.NODE_ENV === "production";
const scriptSrc = `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  basePath: "/admin",
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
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
              "img-src 'self' data: https:",
              scriptSrc,
              "script-src-attr 'none'",
              "style-src 'self' 'unsafe-inline'",
              "font-src 'self' data:",
              "connect-src 'self' https:",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "object-src 'none'",
              "worker-src 'self'",
              ...(isProd ? ["upgrade-insecure-requests"] : []),
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
