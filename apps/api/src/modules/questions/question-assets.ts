/**
 * Shared limits for question illustration uploads. Kept dependency-free so controllers and services
 * agree. The 4 MB ceiling is deliberate: Vercel Functions reject request bodies above 4.5 MB before
 * the handler runs, and multipart framing takes a slice of that budget.
 */
export const ASSET_MAX_BYTES = 4 * 1024 * 1024;
export const ASSET_MAX_PER_QUESTION = 10;

/**
 * SVG is deliberately excluded: it can carry script and question assets are served from a
 * signed storage URL where content sniffing is not guaranteed.
 */
export const ASSET_ALLOWED_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function assetExtensionFor(mimeType: string): string | null {
  return ASSET_ALLOWED_MIME[mimeType.toLowerCase()] ?? null;
}
