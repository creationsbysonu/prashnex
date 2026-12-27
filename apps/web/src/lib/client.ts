export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  for (const part of document.cookie.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const csrf = UNSAFE_METHODS.has(method) ? readCookie("px_csrf") : undefined;
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body && !isFormData ? { "content-type": "application/json" } : {}),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      // Let the mounted SessionGuard send the learner back to sign-in once.
      window.dispatchEvent(new Event("px:unauthorized"));
    }
    let message = "The request could not be completed.";
    try {
      const problem = (await response.json()) as { detail?: string; title?: string };
      message = problem.detail ?? problem.title ?? message;
    } catch {
      // Non-JSON errors fall back to the generic message.
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export function setLocaleCookie(locale: "en" | "ne"): void {
  document.cookie = `px_locale=${locale}; path=/; max-age=31536000; samesite=lax`;
}
