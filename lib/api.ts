import "server-only";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function apiRequest(
  path: `/${string}`,
  options: RequestInit = {},
  token?: string,
): Promise<unknown> {
  const environment = process.env.NEXT_PUBLIC_API_ENV;
  if (environment !== "staging" && environment !== "production") {
    throw new Error("API environment must be staging or production.");
  }
  const baseUrl =
    environment === "production"
      ? process.env.NEXT_PUBLIC_PRODUCTION_API_URL
      : process.env.NEXT_PUBLIC_STAGING_API_URL;
  if (!baseUrl) throw new Error("API URL is not configured.");

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/+$/, "")}${path}`, {
      ...options,
      headers,
      cache: "no-store",
      signal: options.signal ?? AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error("Unable to reach the server. Please try again.");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok || (isRecord(data) && data.success === false)) {
    const message =
      isRecord(data) && typeof data.message === "string"
        ? data.message
        : "Request failed. Please try again.";
    throw new ApiError(message, response.status);
  }
  return data;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
