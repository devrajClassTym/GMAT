"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AuthUser } from "../lib/auth";

const AuthContext = createContext<AuthUser | null>(null);

export function AuthSessionProvider({
  user,
  children,
}: {
  user: AuthUser | null;
  children: ReactNode;
}) {
  return <AuthContext.Provider value={user}>{children}</AuthContext.Provider>;
}

export function useAuthUser() {
  return useContext(AuthContext);
}
