"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "./auth-session";

export function RequireAuth({ children, next }: { children: ReactNode; next: string }) {
  const { user, loading, error } = useAuthSession();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !error && !user) {
      router.replace(`/login?${new URLSearchParams({ next })}`);
    }
  }, [user, loading, error, next, router]);

  if (error) return <p className="p-6 text-center" role="alert">{error}</p>;
  if (loading || !user) return <p role="status">Checking login…</p>;
  return children;
}
