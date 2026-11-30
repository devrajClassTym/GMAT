import { Suspense } from "react";
import { RequireAuth } from "../require-auth";
import type { Metadata } from "next";
import { ExamScreen } from "./exam-screen";

export const metadata: Metadata = { title: "Exam Mode | GMAT Prep" };

export default function ExamPage() {
  return (
    <Suspense fallback={<p role="status">Checking login…</p>}>
      <RequireAuth next="/exam">
        <ExamScreen />
      </RequireAuth>
    </Suspense>
  );
}
