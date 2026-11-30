"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AUTH_TOKEN, type AuthUser } from "../lib/auth";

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
        const token = localStorage.getItem(AUTH_TOKEN);
        let user: AuthUser | null = null;
        if (token) {
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (response.status === 401 || response.status === 403) {
            localStorage.removeItem(AUTH_TOKEN);
          } else {
            if (!response.ok) throw new Error("Unable to check your login. Please reload to try again.");
            const profile = await response.json();
            if (!profile || (typeof profile.id !== "string" && typeof profile.id !== "number") || typeof profile.name !== "string") {
              throw new Error("The server returned an invalid user profile.");
            }
            user = { id: String(profile.id), name: profile.name };
          }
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
