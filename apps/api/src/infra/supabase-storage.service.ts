import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { env } from "../config/env";

/** Assets are served through short-lived signed URLs; the bucket itself stays private. */
const DEFAULT_URL_TTL_SECONDS = 60 * 60;
/** Attempts can run for hours; the image must still resolve when a learner returns to a question. */
export const QUESTION_ASSET_DELIVERY_TTL_SECONDS = 6 * 60 * 60;
const REQUEST_TIMEOUT_MS = 10_000;

export interface StoredObjectInput {
  /** Object key inside the private bucket, e.g. questions/<uuid>/<uuid>.png */
  key: string;
  body: Buffer;
  contentType: string;
}

interface BatchSignedUrlResponse {
  path?: string;
  signedURL?: string;
  error?: string;
}

const SIGN_BATCH_SIZE = 100;

/**
 * Minimal Supabase Storage client over the REST API.
 *
 * The API is the only holder of the service-role key. Browser clients never receive a Supabase
 * key: they receive short-lived signed URLs, and all authorisation happens in the API first.
 */
@Injectable()
export class SupabaseStorageService {
  private readonly logger = new Logger(SupabaseStorageService.name);
  private readonly baseUrl = env.SUPABASE_URL
    ? `${env.SUPABASE_URL}/storage/v1`
    : null;
  private readonly serviceKey = env.SUPABASE_SERVICE_ROLE_KEY ?? null;
  private readonly bucket = env.SUPABASE_STORAGE_BUCKET;

  get enabled(): boolean {
    return Boolean(this.baseUrl && this.serviceKey);
  }

  get bucketName(): string {
    return this.bucket;
  }

  get configuredUrlTtlSeconds(): number {
    return DEFAULT_URL_TTL_SECONDS;
  }

  /** Reject keys that did not originate from this service, so a corrupted row cannot be abused. */
  isManagedKey(key: string): boolean {
    return /^questions\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$/i.test(key);
  }

  async uploadObject(input: StoredObjectInput): Promise<void> {
    const response = await this.request(
      `/object/${this.bucket}/${encodeKey(input.key)}`,
      {
        method: "POST",
        headers: {
          "content-type": input.contentType,
          "cache-control": "private, max-age=3600",
          "x-upsert": "false",
        },
        body: input.body,
      },
    );

    if (!response.ok) {
      this.logger.error(
        JSON.stringify({
          event: "storage_upload_failed",
          status: response.status,
          key: input.key,
        }),
      );
      throw new ServiceUnavailableException("Asset storage is unavailable. Please try again.");
    }
  }

  /** Public bucket used for study notes and notice attachments. */
  private readonly publicBucket = "study-notes";

  isManagedPublicKey(key: string): boolean {
    return (
      /^(notices|exam-notes)\/[0-9a-f-]{36}\.(png|jpg|jpeg|webp|gif|pdf|doc|docx|xls|xlsx|ppt|pptx|txt)$/i.test(
        key,
      ) || /^forum\/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$/i.test(key)
    );
  }

  /** Create a short-lived signed upload URL so admins can upload large files directly to storage. */
  async createPublicUploadUrl(
    key: string,
    _contentType: string,
  ): Promise<{ uploadUrl: string; publicUrl: string }> {
    const response = await this.request(`/object/upload/sign/${this.publicBucket}/${encodeKey(key)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    if (!response.ok) {
      this.logger.error(
        JSON.stringify({ event: "public_storage_sign_failed", status: response.status, key }),
      );
      throw new ServiceUnavailableException("Upload storage is unavailable. Please try again.");
    }
    const payload = (await response.json()) as { url?: string };
    if (!payload.url || !this.baseUrl) {
      throw new ServiceUnavailableException("Upload storage returned no upload URL.");
    }
    return {
      uploadUrl: payload.url.startsWith("http") ? payload.url : `${this.baseUrl}${payload.url}`,
      publicUrl: this.publicObjectUrl(key),
    };
  }

  publicObjectUrl(key: string): string {
    const base = env.SUPABASE_URL?.replace(/\/+$/, "") ?? "";
    return `${base}/storage/v1/object/public/${this.publicBucket}/${encodeKey(key)}`;
  }

  async uploadPublicObject(input: StoredObjectInput): Promise<void> {
    const response = await this.request(
      `/object/${this.publicBucket}/${encodeKey(input.key)}`,
      {
        method: "POST",
        headers: {
          "content-type": input.contentType,
          "cache-control": "public, max-age=31536000, immutable",
          "x-upsert": "false",
        },
        body: input.body,
      },
    );
    if (!response.ok) {
      this.logger.error(
        JSON.stringify({ event: "public_storage_upload_failed", status: response.status, key: input.key }),
      );
      throw new ServiceUnavailableException("Attachment storage is unavailable. Please try again.");
    }
  }

  async removePublicObject(key: string): Promise<void> {
    if (!this.isManagedPublicKey(key)) return;
    const response = await this.request(
      `/object/${this.publicBucket}/${encodeKey(key)}`,
      { method: "DELETE" },
    );
    if (!response.ok && response.status !== 404) {
      this.logger.warn(
        JSON.stringify({ event: "public_storage_delete_failed", status: response.status, key }),
      );
    }
  }

  async removeObject(key: string): Promise<void> {
    if (!this.isManagedKey(key)) return;
    const response = await this.request(`/object/${this.bucket}/${encodeKey(key)}`, {
      method: "DELETE",
    });
    if (!response.ok && response.status !== 404) {
      // Deleting the database row already succeeded; a stale object is cheaper than failing the
      // request, and the bucket has no public access path.
      this.logger.warn(
        JSON.stringify({ event: "storage_delete_failed", status: response.status, key }),
      );
    }
  }

  /** Returns null instead of throwing: a missing image must not break an attempt or result page. */
  async signedUrl(key: string, expiresIn = DEFAULT_URL_TTL_SECONDS): Promise<string | null> {
    const urls = await this.signedUrls([key], expiresIn);
    return urls.get(key) ?? null;
  }

  /**
   * Batch signing used by attempt and result payloads. Supabase accepts up to 100 paths per
   * request, so a 100-question mock is one or two calls instead of one per image. Failures are
   * omitted, not fatal.
   */
  async signedUrls(
    keys: readonly string[],
    expiresIn = DEFAULT_URL_TTL_SECONDS,
  ): Promise<Map<string, string>> {
    const results = new Map<string, string>();
    if (!this.enabled) return results;
    const unique = [...new Set(keys)].filter((key) => this.isManagedKey(key));

    for (let start = 0; start < unique.length; start += SIGN_BATCH_SIZE) {
      const batch = unique.slice(start, start + SIGN_BATCH_SIZE);
      try {
        const response = await this.request(`/object/sign/${this.bucket}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ expiresIn, paths: batch }),
        });
        if (!response.ok) {
          this.logger.warn(
            JSON.stringify({ event: "storage_sign_failed", status: response.status, count: batch.length }),
          );
          continue;
        }
        const payload = (await response.json()) as BatchSignedUrlResponse[];
        for (const entry of payload) {
          if (!entry.path || !entry.signedURL) continue;
          const url = this.resolveSignedUrl(entry.signedURL);
          if (url) results.set(entry.path, url);
        }
      } catch {
        // Signing is best-effort; the caller omits unavailable images.
      }
    }

    return results;
  }

  private resolveSignedUrl(signedURL: string | undefined): string | null {
    if (!signedURL || !this.baseUrl) return null;
    if (/^https?:\/\//i.test(signedURL)) return signedURL;
    return `${this.baseUrl}${signedURL.startsWith("/") ? "" : "/"}${signedURL}`;
  }

  private async request(path: string, init: RequestInit): Promise<Response> {
    if (!this.baseUrl || !this.serviceKey) {
      throw new ServiceUnavailableException("Asset storage is not configured.");
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: {
          authorization: `Bearer ${this.serviceKey}`,
          apikey: this.serviceKey,
          ...init.headers,
        },
        signal: controller.signal,
      });
    } catch (error) {
      this.logger.error(
        JSON.stringify({
          event: "storage_request_failed",
          path: path.split("?")[0],
          reason: error instanceof Error ? error.name : "unknown",
        }),
      );
      throw new ServiceUnavailableException("Asset storage is unavailable. Please try again.");
    } finally {
      clearTimeout(timeout);
    }
  }
}

function encodeKey(key: string): string {
  return key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

/** Random, unguessable object key rooted at the owning question. */
export function questionAssetKey(questionId: string, extension: string): string {
  return `questions/${questionId}/${randomUUID()}.${extension}`;
}
