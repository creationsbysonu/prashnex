// In production the API is a sibling service of this app in one Vercel project, so a relative
// path keeps the request same-origin and the session cookie works without CORS.
// Locally the admin console runs on its own port under /admin, where a relative call would hit the
// Next.js dev server instead of the API: set NEXT_PUBLIC_API_ORIGIN=http://localhost:4000 for that.
const apiOrigin = process.env.NEXT_PUBLIC_API_ORIGIN?.replace(/\/$/, "");

export const API_BASE = apiOrigin ? `${apiOrigin}/api/v1` : "/api/v1";

export class AdminApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "AdminApiError";
  }
}

export async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      // FormData must set its own multipart boundary; only string bodies are JSON.
      ...(typeof init.body === "string" ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    let message = "Request failed.";
    try {
      const problem = (await response.json()) as { detail?: string };
      message = problem.detail ?? message;
    } catch {
      // ignore non-JSON bodies
    }
    throw new AdminApiError(response.status, message);
  }

  return (await response.json()) as T;
}
