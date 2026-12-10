/** The localStorage key used for the application token returned by auth APIs. */
export const AUTH_TOKEN_STORAGE_KEY = "gmat-practice-auth-token";

function getAuthToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** The one way the browser talks to the backend. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Short reason from the server, e.g. "email_taken" or "diagnostic_expired". */
    public code?: string,
    /** The whole error body, for safe extras such as an existing session id. */
    public data?: Record<string, unknown>,
  ) {
    super(message);
  }
}

/** True for "no connection" style failures, where retrying the same request is safe. */
export const isNetworkError = (error: unknown) =>
  !(error instanceof ApiError) || error.status >= 500;

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    const token = getAuthToken();
    const headers: HeadersInit = {};
    if (init.body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: Object.keys(headers).length ? headers : undefined,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new Error("No connection to the server. Check your internet and try again.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data && typeof data.error === "string" ? data.error : "Something went wrong. Please try again.";
    const code = data && typeof data.code === "string" ? data.code : undefined;
    throw new ApiError(response.status, message, code, data ?? undefined);
  }
  return data as T;
}
