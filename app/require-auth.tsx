import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthUser } from "../lib/auth";

export async function RequireAuth({
  children,
  next,
}: {
  children: ReactNode;
  next: string;
}) {
  if (!(await getAuthUser())) {
    redirect(`/login?${new URLSearchParams({ next })}`);
  }
  return children;
}
