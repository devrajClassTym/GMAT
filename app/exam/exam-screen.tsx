"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "../../lib/api";
import { type ExamOptions } from "../../lib/exam";
import { formatTime } from "../diagnostic/attempt";
import { DiagnosticHeader, DiagnosticIcon } from "../diagnostic/ui";

const PAGE =
  "min-h-svh text-foreground bg-background [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50 [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-focus [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-4";
const PRIMARY =
  "inline-flex items-center justify-center gap-[13px] bg-accent text-button-text border border-transparent py-3 px-[17px] rounded-[7px] text-[12px] font-[550] [&_svg]:w-4 [&_svg]:h-4";

const RULES = [
  "The clock runs on our server. It keeps running if you close the tab, and you come back to the same exam.",
  "No AI Mentor, hints, solutions or right/wrong while the exam runs.",
  "Every answer is saved as you pick it. You can go back, change answers and mark questions “Review later” until you submit.",
  "When time runs out the exam ends and your saved answers count. Unanswered questions are shown as unanswered.",
  "Afterwards you see your result, each skill with how many questions it is based on, the solutions, and you can note why you missed a question.",
];

/** Exam Mode setup (D42): pick one section exam at official length and timing, or resume the running one. */
export function ExamScreen() {
  const router = useRouter();
  const [options, setOptions] = useState<ExamOptions | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<ExamOptions>("/exams/options")
      .then((o) => { if (!cancelled) setOptions(o); })
      .catch((e: Error) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, []);

  async function start(section: string) {
    setStarting(section);
    setError("");
    try {
      const session = await api<{ id: string }>("/sessions", { body: { mode: "exam", section } });
      router.push(`/exam/take?session=${session.id}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === "exam_in_progress" && typeof e.data?.session_id === "string") {
        router.push(`/exam/take?session=${e.data.session_id}`);
        return;
      }
      setStarting(null);
      setError(e instanceof Error ? e.message : "Could not start the exam. Please try again.");
    }
  }

  const running = options?.running;
  // Time left on the server's clock when the page loaded.
  const left = running?.deadline_at ? Date.parse(running.deadline_at) - Date.parse(running.server_now) : 0;

  return (
    <div className={PAGE}>
      <DiagnosticHeader label="EXAM MODE" />
      <main className="max-w-250 m-auto pt-10 px-10 pb-17.5 max-[900px]:px-6 max-[600px]:px-4 max-[600px]:pt-7">
        <span className="text-[9px] tracking-[1.8px] font-semibold text-accent">{options?.label.toUpperCase() ?? "CUSTOM PRACTICE EXAM"}</span>
        <h1 className="text-[clamp(25px,_3vw,_34px)] font-[550] tracking-[-1px] leading-[1.2] mt-3 mb-2.5">Sit one section, under real timing.</h1>
        <p className="text-[13px] text-muted leading-[1.7] mb-7 max-w-170">
          {options?.note ?? "Official section length and timing. Not adaptive and not an official GMAT simulation, so no score is predicted."}{" "}
          Every exam uses questions you have not seen before.
        </p>

        {error && <p role="alert" className="border border-danger bg-surface text-danger py-3 px-4 text-[12px] rounded-[7px] mb-6">{error}</p>}
        {!options && !error && <p role="status" className="text-muted text-[13px]">Loading exams…</p>}

        {running && (
          <section className="border-2 border-accent rounded-[14px] bg-surface p-6 mb-7 flex items-center gap-5 flex-wrap" aria-labelledby="running-title">
            <span className="grid place-items-center w-11 h-11 border border-line rounded-[12px] text-accent"><DiagnosticIcon name="clock" /></span>
            <div className="mr-auto">
              <h2 id="running-title" className="text-[16px] font-semibold m-0">You have an exam in progress</h2>
              <p className="text-[12px] text-muted m-0 mt-1">
                {options.sections.find((s) => s.id === running.section)?.name ?? "Exam"} · about {formatTime(Math.max(0, left))} left. The clock is still running.
              </p>
            </div>
            <button type="button" className={PRIMARY} onClick={() => router.push(`/exam/take?session=${running.session_id}`)}>
              Resume exam <DiagnosticIcon name="arrow" />
            </button>
          </section>
        )}

        {options && (
          <div className="grid grid-cols-3 gap-4 max-[900px]:grid-cols-1">
            {options.sections.map((s) => (
              <section key={s.id} className="border border-line rounded-[14px] bg-surface p-6 flex flex-col shadow-[0_8px_35px_var(--shadow)]" aria-labelledby={`exam-${s.id}`}>
                <h2 id={`exam-${s.id}`} className="text-[17px] font-semibold m-0">{s.name}</h2>
                <p className="text-[13px] m-0 mt-2"><strong>{s.questions} questions</strong> · {s.minutes} minutes</p>
                <p className="text-[11px] text-muted mt-1 mb-5">
                  {s.available ? `${s.new_questions >= s.questions ? "Enough" : s.new_questions} new questions available` : `Only ${s.new_questions} new questions left in this section, so a full exam is not possible.`}
                </p>
                <button
                  type="button"
                  className={`${PRIMARY} mt-auto`}
                  disabled={!s.available || Boolean(running) || starting !== null}
                  onClick={() => void start(s.id)}
                >
                  {starting === s.id ? "Starting…" : "Start exam"} <DiagnosticIcon name="arrow" />
                </button>
              </section>
            ))}
          </div>
        )}

        <section className="mt-8 border border-line rounded-[14px] p-6" aria-labelledby="rules-title">
          <h2 id="rules-title" className="text-[14px] font-semibold m-0 mb-3">How the exam works</h2>
          <ul className="m-0 pl-5 list-disc grid gap-2 text-[12px] text-muted leading-[1.7]">
            {RULES.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </section>
      </main>
    </div>
  );
}
