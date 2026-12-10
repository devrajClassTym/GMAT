import { Suspense } from "react";
import type { Metadata } from "next";
import { RequireAuth } from "../../require-auth";
import { ExamResultScreen } from "./exam-result";

export const metadata: Metadata = { title: "Exam result | GMAT Prep" };

export default function ExamResultPage() {
  return (
    <Suspense fallback={<p role="status">Checking login…</p>}>
      <RequireAuth next="/exam">
        <ExamResultScreen />
      </RequireAuth>
    </Suspense>
  );
}
