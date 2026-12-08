export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body ? { "content-type": "application/json" } : {}),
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
