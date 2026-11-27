import type { NextConfig } from "next";

// The admin console is served at /admin by the single Vercel project (see the root
// vercel.json). `basePath` keeps its routes and assets under that prefix, and in production the
// API is a sibling service on the same origin, so the browser reaches it at /api/v1 with no proxy.
//
// There is deliberately no /api/v1 rewrite here: Next.js prefixes `basePath` onto rewrite sources,
// so a source of "/api/v1/:path*" would only ever match "/admin/api/v1/:path*". For local
// development, set NEXT_PUBLIC_API_ORIGIN (see src/lib/api.ts) to talk to the API directly.

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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
        ],
      },
    ];
  },
};

export default nextConfig;
