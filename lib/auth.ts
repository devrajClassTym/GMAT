import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { ApiError, apiRequest, isRecord } from "./api";

export const AUTH_COOKIE = "gmat_token";
export type AuthUser = { id: string; name: string };

// Deduplicate checks within one server render, never across users or requests.
export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return null;

  try {
    const user = await apiRequest("/user/me", {}, token);
    if (
      !isRecord(user) ||
      (typeof user.id !== "string" && typeof user.id !== "number") ||
      typeof user.name !== "string"
    ) {
      throw new Error("The server returned an invalid user profile.");
    }
    return { id: String(user.id), name: user.name };
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      return null;
    }
    throw error;
  }
});
