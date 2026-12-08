"use client";

import Link from "next/link";
import { DiagnosticHeader, DiagnosticIcon } from "../diagnostic/ui";

/**
 * Exam Mode needs its own server-side timer and form (a later phase). Until
 * then this page says so, instead of running on sample questions with an
 * answer key in the browser (rule 1).
 */
export function ExamScreen() {
  return (
    <div className="min-h-svh text-foreground bg-background">
      <DiagnosticHeader label="EXAM MODE" />
      <main className="max-w-140 m-auto py-20 px-6 text-center">
        <span className="inline-grid place-items-center w-11 h-11 bg-[color-mix(in_srgb,_var(--accent)_10%,_var(--surface))] border border-line rounded-[12px] text-accent">
          <DiagnosticIcon name="clock" />
        </span>
        <h1 className="text-[clamp(24px,_3vw,_32px)] font-[550] tracking-[-1px] mt-5 mb-3">Exam Mode is coming soon.</h1>
        <p className="text-[13px] text-muted leading-[1.7]">
          Timed mock exams arrive in a later update. Meanwhile, practice builds the same skills.
        </p>
        <Link
          href="/diagnostic/practice"
          className="inline-flex items-center justify-center gap-[13px] mt-6 bg-accent text-button-text py-3 px-[17px] rounded-[7px] text-[12px] font-[550] focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-offset-4"
        >
          Go to practice
          <DiagnosticIcon name="arrow" />
        </Link>
      </main>
    </div>
  );
}
