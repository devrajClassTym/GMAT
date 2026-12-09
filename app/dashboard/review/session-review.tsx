"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { formatDate, formatSeconds, type SessionReview, type Solution } from "../../../lib/dashboard";
import { AppHeader } from "../components/app-header";
import { BUTTON, CARD, CHIP, EYEBROW, SHELL, StatusMessage } from "../components/page-shell";

const RESULT: Record<SessionReview["questions"][number]["result"], { label: string; tone: string }> = {
  correct: { label: "Correct", tone: "solid" },
  incorrect: { label: "Wrong", tone: "focus" },
  timed_out: { label: "Time ran out", tone: "muted" },
  not_answered: { label: "Not answered", tone: "muted" },
};

/** Session review (rules doc, Recent sessions): every question with result, time, reason and solution. */
export function SessionReviewScreen() {
  const sessionId = useSearchParams().get("session") ?? "";
  const [data, setData] = useState<SessionReview | null>(null);
  const [error, setError] = useState("");
  const [solutions, setSolutions] = useState<Record<string, Solution | "loading" | "failed">>({});

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await api<SessionReview>(`/dashboard/sessions/${encodeURIComponent(sessionId)}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this session.");
    }
  }, [sessionId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    void load();
  }, [load]);

  async function showSolution(questionId: string) {
    if (solutions[questionId] && solutions[questionId] !== "failed") {
      setSolutions((s) => {
        const next = { ...s };
        delete next[questionId];
        return next;
      });
      return;
    }
    setSolutions((s) => ({ ...s, [questionId]: "loading" }));
    try {
      const solution = await api<Solution>(`/sessions/${sessionId}/questions/${encodeURIComponent(questionId)}/solution`);
      setSolutions((s) => ({ ...s, [questionId]: solution }));
    } catch {
      setSolutions((s) => ({ ...s, [questionId]: "failed" }));
    }
  }

  return (
    <div className={SHELL}>
      <AppHeader current="/dashboard" mistakeCount={null} />
      <main className="max-w-295 pt-7.5 px-6 pb-18 mx-auto grid grid-cols-[minmax(0,1fr)] gap-6 max-[640px]:pt-5 max-[640px]:px-4">
        <Link href="/dashboard" className="text-[#ac1c43] font-bold underline w-fit">← Back to dashboard</Link>
        {error ? (
          <StatusMessage onRetry={() => void load()}>{error}</StatusMessage>
        ) : !data ? (
          <StatusMessage>Loading this session…</StatusMessage>
        ) : (
          <section className={CARD} aria-labelledby="review-title">
            <p className={EYEBROW}>SESSION REVIEW</p>
            <h1 className="text-[26px] font-[750] tracking-[-.6px] m-0" id="review-title">{data.label}</h1>
            <p className="text-[#6c768a] mt-1 mb-4">
              {data.completed_at ? `${formatDate(data.completed_at)} · ` : ""}{data.correct} of {data.total} correct
              {data.median_ms !== null ? ` · your usual time per question is ${formatSeconds(data.median_ms)}` : ""}
            </p>
            <ol className="list-none m-0 p-0 grid gap-2.5">
              {data.questions.map((q) => {
                const result = RESULT[q.result];
                const solution = solutions[q.question_id];
                return (
                  <li key={q.question_id} className="border border-[#e5eaf3] rounded-xl p-3.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <strong className="w-7">{q.position}.</strong>
                      <span className="min-w-0 flex-1 basis-60">
                        <span className="block font-bold">{q.skill_name}</span>
                        {q.topic && <span className="text-[#6c768a] text-xs">{q.topic}</span>}
                      </span>
                      <span className={CHIP} data-tone={result.tone}>{result.label}</span>
                      <span className="text-xs text-[#4e5b75] w-16">{formatSeconds(q.active_ms)}</span>
                      {q.pace && (
                        <span className={CHIP} data-tone="watch" title={`Compared with your usual ${formatSeconds(data.median_ms)}`}>
                          {q.pace === "slow" ? "Much slower than usual" : "Much faster than usual"}
                        </span>
                      )}
                      {q.is_repeat && <span className={CHIP} data-tone="muted">Repeat</span>}
                      {q.solution_available && (
                        <button type="button" className={BUTTON} aria-expanded={!!solution && solution !== "failed"} onClick={() => void showSolution(q.question_id)}>
                          {solution && solution !== "failed" ? "Hide solution" : "View solution"}
                        </button>
                      )}
                    </div>
                    {q.reason_label && <p className="mt-2 mb-0 text-xs text-[#4e5b75]"><strong>Your reason: </strong>{q.reason_label}</p>}
                    {solution === "loading" && <p className="mt-2 mb-0 text-xs" role="status">Loading the solution…</p>}
                    {solution === "failed" && <p className="mt-2 mb-0 text-xs text-[#b51b43]" role="alert">Could not load the solution. Try again.</p>}
                    {solution && typeof solution === "object" && (
                      <div className="mt-3 rounded-lg bg-[#f8f9fc] p-3 text-[13px] leading-relaxed">
                        {solution.your_choice_rationale && <p className="m-0 mb-2"><strong>Why your choice is tempting: </strong>{solution.your_choice_rationale}</p>}
                        {solution.steps.length > 0 && <ol className="m-0 pl-5 grid gap-1">{solution.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>}
                        {solution.explanation && <p className="mt-2 mb-0">{solution.explanation}</p>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </main>
    </div>
  );
}
