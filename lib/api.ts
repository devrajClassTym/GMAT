/**
 * The one way the browser talks to the backend. The sign-in and diagnostic
 * cookies are HttpOnly, so they travel with `credentials: "include"` and page
 * scripts never see them.
 */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** True for "no connection" style failures, where retrying the same request is safe. */
export const isNetworkError = (error: unknown) =>
  !(error instanceof ApiError) || error.status >= 500;

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      credentials: "include",
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new Error("No connection to the server. Check your internet and try again.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data && typeof data.error === "string" ? data.error : "Something went wrong. Please try again.";
    throw new ApiError(response.status, message);
  }
  return data as T;
}
