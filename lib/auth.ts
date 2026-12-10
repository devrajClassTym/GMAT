import { api, AUTH_TOKEN_STORAGE_KEY } from "./api";

export type AuthUser = { id: string; name: string };

/** Signs out by clearing the browser-stored application token. */
export async function signOut() {
  await api("/auth/logout", { body: {} }).catch(() => undefined);
  try {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem("gmat-practice-session");
  } catch { /* nothing stored */ }
  window.location.replace("/");
}
