import type { MetadataRoute } from "next";
import { EXAM_SLUGS, PUBLIC_PATHS, SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const paths: string[] = [
    ...PUBLIC_PATHS,
    ...EXAM_SLUGS.map((slug) => `/exams/${slug}`),
  ];

  const entries: MetadataRoute.Sitemap = [];
  for (const path of paths) {
    const clean = path === "" ? "" : path;
    const enUrl = `${SITE_URL}/en${clean}`;
    const neUrl = `${SITE_URL}/ne${clean}`;
    const languages = { en: enUrl, ne: neUrl, "x-default": enUrl };
    for (const locale of ["en", "ne"] as const) {
      entries.push({
        url: `${SITE_URL}/${locale}${clean}`,
        lastModified: now,
        changeFrequency: clean === "" || clean === "/exams" || clean === "/notes" ? "daily" : "weekly",
        priority: clean === "" ? 1 : clean.startsWith("/exams") ? 0.8 : clean === "/notes" ? 0.7 : 0.5,
        alternates: { languages },
      });
    }
  }
  return entries;
}
