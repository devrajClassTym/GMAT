import { Suspense } from "react";
import { RequireAuth } from "../require-auth";
import type { Metadata } from "next";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = { title: "Dashboard | GMAT Prep" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<p role="status">Checking login…</p>}>
      <RequireAuth next="/dashboard">
        <Dashboard />
      </RequireAuth>
    </Suspense>
  );
}
