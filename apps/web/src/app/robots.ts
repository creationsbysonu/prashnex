import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const PRIVATE_PATHS = [
  "dashboard",
  "progress",
  "saved",
  "settings",
  "onboarding",
  "practice",
  "sign-in",
  "auth",
  "results",
];

export default function robots(): MetadataRoute.Robots {
  const disallow: string[] = ["/api/", "/admin"];
  for (const locale of ["en", "ne"]) {
    for (const path of PRIVATE_PATHS) {
      disallow.push(`/${locale}/${path}`);
    }
  }
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
