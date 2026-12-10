export type AuthUser = { id: string; name: string };

/** Signs out by asking the server to clear the HttpOnly sign-in cookie. */
export async function signOut() {
  const { api } = await import("./api");
  await api("/auth/logout", { body: {} }).catch(() => undefined);
  try { localStorage.removeItem("gmat-practice-session"); } catch { /* nothing stored */ }
  window.location.replace("/");
}
