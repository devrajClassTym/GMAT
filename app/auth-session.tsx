"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "../lib/api";
import type { AuthUser } from "../lib/auth";

const AuthContext = createContext<{
  user: AuthUser | null;
  loading: boolean;
  error: string;
}>({ user: null, loading: true, error: "" });

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState({
    user: null as AuthUser | null,
    loading: true,
    error: "",
  });

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        let user: AuthUser | null = null;
        try {
          // The sign-in cookie is sent automatically; 401 simply means signed out.
          const profile = await api<{ id?: unknown; name?: unknown }>("/user/me");
          if (!profile || (typeof profile.id !== "string" && typeof profile.id !== "number") || typeof profile.name !== "string") {
            throw new Error("The server returned an invalid user profile.");
          }
          user = { id: String(profile.id), name: profile.name };
        } catch (error) {
          if (!(error instanceof ApiError && (error.status === 401 || error.status === 403))) throw error;
        }
        if (active) setSession({ user, loading: false, error: "" });
      } catch {
        if (active) setSession({ user: null, loading: false, error: "Unable to check your login. Please reload to try again." });
      }
    }
    void loadSession();
    return () => { active = false; };
  }, []);

  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>;
}

export function useAuthSession() {
  return useContext(AuthContext);
}

export function useAuthUser() {
  return useAuthSession().user;
}
