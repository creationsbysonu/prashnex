import type { MetadataRoute } from "next";
import { EXAM_SLUGS, PUBLIC_PATHS, SITE_URL } from "@/lib/seo";

const MAIN_NAV_PATHS = new Set([
  "/exams",
  "/daily",
  "/notes",
  "/vocab",
  "/notices",
  "/features",
  "/pricing",
  "/help",
]);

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
    const isExamDetail = clean.startsWith("/exams/");
    const priority = clean === "" ? 1 : isExamDetail ? 0.7 : MAIN_NAV_PATHS.has(clean) ? 0.8 : 0.5;
    const changeFrequency =
      clean === "" || clean === "/exams" || clean === "/notes"
        ? "daily"
        : MAIN_NAV_PATHS.has(clean) || isExamDetail
          ? "weekly"
          : "monthly";
    for (const locale of ["en", "ne"] as const) {
      entries.push({
        url: `${SITE_URL}/${locale}${clean}`,
        lastModified: now,
        changeFrequency,
        priority,
        alternates: { languages },
      });
    }
  }
  return entries;
}
