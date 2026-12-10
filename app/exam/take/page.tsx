import { Suspense } from "react";
import type { Metadata } from "next";
import { RequireAuth } from "../../require-auth";
import { ExamRun } from "./exam-run";

export const metadata: Metadata = { title: "Exam in progress | GMAT Prep" };

export default function ExamTakePage() {
  return (
    <Suspense fallback={<p role="status">Checking login…</p>}>
      <RequireAuth next="/exam">
        <ExamRun />
      </RequireAuth>
    </Suspense>
  );
}
