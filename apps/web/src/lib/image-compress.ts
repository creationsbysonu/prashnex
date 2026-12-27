export type ForumImageErrorCode = "type" | "size" | "read" | "encode";

export class ForumImageError extends Error {
  readonly code: ForumImageErrorCode;

  constructor(code: ForumImageErrorCode) {
    super(code);
    this.code = code;
    this.name = "ForumImageError";
  }
}

export const FORUM_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
export const FORUM_IMAGE_MAX_EDGE = 1280;
export const FORUM_IMAGE_TARGET_BYTES = 400 * 1024;
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const SERVER_SAFE_BYTES = 500 * 1024;
const SAFE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function loadImage(file: File): Promise<{ image: HTMLImageElement; url: string }> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ image, url });
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ForumImageError("read"));
    };
    image.src = url;
  });
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Shrinks a forum image in the browser before upload. It keeps the long edge under 1280 px and
 * re-encodes as WebP (JPEG when WebP is unavailable), removing EXIF data and keeping posts light.
 */
export async function compressForumImage(file: File): Promise<File> {
  if (!SAFE_TYPES.has(file.type.toLowerCase())) {
    throw new ForumImageError("type");
  }
  if (file.size <= 0 || file.size > MAX_SOURCE_BYTES) {
    throw new ForumImageError("size");
  }

  let loaded: { image: HTMLImageElement; url: string };
  try {
    loaded = await loadImage(file);
  } catch (error) {
    throw error instanceof ForumImageError ? error : new ForumImageError("read");
  }

  const { image, url } = loaded;
  try {
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;
    if (!sourceWidth || !sourceHeight) throw new ForumImageError("read");

    let scale = Math.min(1, FORUM_IMAGE_MAX_EDGE / Math.max(sourceWidth, sourceHeight));
    let quality = 0.8;
    let output: Blob | null = null;

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(sourceWidth * scale));
      canvas.height = Math.max(1, Math.round(sourceHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new ForumImageError("encode");

      // Fill white first so transparent images remain readable if WebP is unavailable.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      output = await canvasBlob(canvas, "image/webp", quality);
      if (!output || output.size === 0) {
        output = await canvasBlob(canvas, "image/jpeg", quality);
      }
      if (!output || output.size === 0) throw new ForumImageError("encode");

      if (output.size <= FORUM_IMAGE_TARGET_BYTES) break;
      if (quality > 0.56) {
        quality -= 0.08;
      } else {
        scale *= 0.8;
        quality = 0.72;
      }
    }

    if (!output || output.size > SERVER_SAFE_BYTES) {
      throw new ForumImageError("size");
    }
    const extension =
      output.type === "image/png" ? "png" : output.type === "image/jpeg" ? "jpg" : "webp";
    return new File([output], `forum-${Date.now()}.${extension}`, {
      type: output.type || "image/webp",
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
