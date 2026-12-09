import { Suspense } from "react";
import type { Metadata } from "next";
import { RequireAuth } from "../../require-auth";
import { SessionReviewScreen } from "./session-review";

export const metadata: Metadata = { title: "Session review | GMAT Prep" };

export default function SessionReviewPage() {
  return (
    <Suspense fallback={<p role="status">Loading…</p>}>
      <RequireAuth next="/dashboard">
        <SessionReviewScreen />
      </RequireAuth>
    </Suspense>
  );
}
