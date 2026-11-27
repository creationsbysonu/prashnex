// Same-origin proxy configured in next.config.ts. Keeping the cookie on the admin
// origin avoids cross-site cookie and CORS problems in production.
export const API_BASE = "/api/v1";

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
