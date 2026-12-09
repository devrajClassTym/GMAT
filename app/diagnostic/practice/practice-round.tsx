"use client";

/**
 * A practice round driven by the server (Phase 1): the server picks each
 * question, saves and marks each answer, and only then returns the solution.
 * The browser never holds an answer key (rule 1).
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, isNetworkError } from "../../../lib/api";
import {
  describeAnswer,
  isComplete,
  sectionName,
  typeName,
  type AnswerValue,
  type StudentQuestion,
} from "../../../lib/question";
import { QuestionView } from "../../components/question-view";
import { formatTime, type ServerSession, type SessionItem } from "../attempt";
import { DiagnosticIcon } from "../ui";
import { DiagnosticModal } from "../modal";
import { AnswerFeedback, type AnswerNote } from "./answer-feedback";
import { RoundReview, reasonLabel } from "./round-review";
import { AiMentor } from "./ai-mentor";
import { emptyChat, useMentorChats } from "./use-mentor-chats";
import type { RoundSummary, Settings } from "./practice-engine";

export const PRACTICE_KEY = "gmat-practice-session";

type Solution = {
  is_correct: boolean;
  correct_answer: AnswerValue & { format?: string };
  steps: string[];
  explanation: string | null;
  your_choice_rationale: string | null;
};

type Item = {
  question: StudentQuestion;
  draft: AnswerValue | null;
  status: "open" | "saving" | "failed" | "saved" | "timeout";
  clientAttemptId: string | null;
  error?: string;
  isCorrect?: boolean;
  solution?: Solution | null;
  timeMs: number;
  /** When the server served it, on the server's clock (per-question timer, rule 2). */
  servedAt: number;
  /** The reason or guess flag saved on the server. */
  note?: AnswerNote | null;
};

export type PracticeStart =
  | { kind: "new"; settings: Settings }
  | { kind: "resume"; sessionId: string };

const outline = "min-h-svh text-foreground bg-background [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50 [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-focus [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-4 [&_input:focus-visible]:outline-3 [&_input:focus-visible]:outline-focus [&_input:focus-visible]:outline-offset-4";
const secondaryButton = "inline-flex items-center justify-center gap-3 border border-line text-foreground bg-surface py-[11px] px-3.5 text-[11px]! rounded-[6px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed [&_svg]:w-[15px] [&_svg]:h-[15px] max-[600px]:py-2.5 max-[600px]:px-3 max-[600px]:gap-1.5";
const primaryButton = "inline-flex items-center justify-center gap-[13px] bg-accent text-button-text border border-transparent py-3 px-[17px] rounded-[7px] text-[12px]! font-[550]! no-underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:w-4 [&_svg]:h-4 [&_svg]:shrink-0";
const dangerButton = "inline-flex items-center justify-center border border-danger text-white bg-danger rounded-[7px] text-[11px]! font-[550]! py-3 px-4 cursor-pointer hover:bg-danger-hover";

function fromServer(item: SessionItem): Item {
  return {
    question: item.question,
    draft: item.answer?.response ?? null,
    status: item.answer ? "saved" : item.timed_out ? "timeout" : "open",
    clientAttemptId: item.answer?.client_attempt_id ?? null,
    isCorrect: item.answer?.is_correct,
    timeMs: 0,
    servedAt: item.served_at ? Date.parse(item.served_at) : Date.now(),
    note: item.reason ? { reason: item.reason.error_reason_code, guessed: item.reason.guessed_correct } : null,
  };
}

/** "Algebra and equations · Ratios and percents · Rest of Quant", or the sections for older rounds. */
const roundLabel = (s: ServerSession | null) =>
  s?.plan?.length
    ? s.plan.map(slot => slot.label).join(" · ")
    : s?.sections?.length
      ? s.sections.map(sectionName).join(", ")
      : "All sections";

const timingOf = (s: ServerSession): Pick<Settings, "timing" | "seconds"> => ({
  timing: s.timing ?? "untimed",
  seconds: s.time_limit_seconds ?? 0,
});

export function PracticeRound({ start, onReset }: { start: PracticeStart; onReset: () => void }) {
  const [session, setSession] = useState<ServerSession | null>(null);
  const [settings, setSettings] = useState<Settings>(
    start.kind === "new" ? start.settings : { topics: null, length: 20, timing: "untimed", seconds: 0 },
  );
  const [items, setItems] = useState<Item[]>([]);
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState<null | "finished" | "stopped" | "timeout" | "no_more">(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  /** Practice waits while an exam runs (Phase 6): link back to it. */
  const [examId, setExamId] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  /** Server clock minus this browser's clock, so timers follow the server (rule 2). */
  const clockOffset = useRef(0);
  const [offset, setOffset] = useState(0);
  const serverNow = () => Date.now() + clockOffset.current;
  const live = useRef({ items, index, session, finished });
  useEffect(() => {
    live.current = { items, index, session, finished };
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const mentorChats = useMentorChats(session?.id ?? null);
  const mentorButton = useRef<HTMLButtonElement>(null);

  const patch = useCallback((i: number, change: Partial<Item>) => {
    setItems(list => list.map((item, n) => (n === i ? { ...item, ...change } : item)));
  }, []);

  const end = useCallback(async (reason: "finished" | "stopped" | "timeout" | "no_more") => {
    const s = live.current.session;
    if (live.current.finished) return;
    live.current.finished = reason;
    setEndedAt(Date.now()); // the clock stops here
    setFinished(reason);
    if (s) {
      await api(`/sessions/${s.id}/complete`, { body: {} }).catch(() => undefined);
      setSummary(await api<RoundSummary>(`/sessions/${s.id}/summary`).catch(() => null));
    }
    try { localStorage.removeItem(PRACTICE_KEY); } catch { /* nothing to clear */ }
  }, []);

  const loadNext = useCallback(async () => {
    const s = live.current.session;
    if (!s) return;
    setLoading(true);
    setError("");
    try {
      const next = await api<{ done: boolean; position?: number; served_at?: string; question?: StudentQuestion }>(`/sessions/${s.id}/next`, { body: {} });
      if (next.done || !next.question) {
        await end(live.current.items.length ? "finished" : "no_more");
        return;
      }
      const question = next.question;
      setItems(list => {
        const at = list.findIndex(item => item.question.question_id === question.question_id);
        if (at >= 0) { setIndex(at); return list; }
        setIndex(list.length);
        const servedAt = next.served_at ? Date.parse(next.served_at) : serverNow();
        return [...list, { question, draft: null, status: "open", clientAttemptId: null, timeMs: 0, servedAt }];
      });
    } catch (e) {
      if (e instanceof ApiError && e.code === "exam_in_progress" && typeof e.data?.session_id === "string") setExamId(e.data.session_id);
      setError(e instanceof Error ? e.message : "Could not load the next question.");
    } finally {
      setLoading(false);
    }
  }, [end]);

  // Start a new session or pick up the one in progress after a refresh.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let s: ServerSession & { questions?: SessionItem[] };
        if (start.kind === "resume") {
          s = await api(`/sessions/${start.sessionId}`);
          if (s.status !== "active") throw new ApiError(404, "That round has ended.");
          setSettings(current => ({
            ...current,
            ...timingOf(s),
            topics: s.topics ?? null,
            length: s.target_count === null ? "unlimited" : s.target_count <= 10 ? 10 : 20,
          }));
        } else {
          const chosen = start.settings;
          s = await api("/sessions", {
            body: {
              mode: "practice",
              target_count: chosen.length === "unlimited" ? null : chosen.length,
              ...(chosen.skill ? { skill: chosen.skill } : { topics: chosen.topics }),
              timing: chosen.timing,
              ...(chosen.timing === "untimed" ? {} : { time_limit_seconds: chosen.seconds }),
            },
          });
        }
        if (cancelled) return;
        clockOffset.current = Date.parse(s.server_now) - Date.now();
        setOffset(clockOffset.current);
        // After a refresh the round's clock continues from when the server started it.
        if (start.kind === "resume") setStartedAt(Date.parse(s.created_at) - clockOffset.current);
        try { localStorage.setItem(PRACTICE_KEY, s.id); } catch { /* resume just won't be offered */ }
        live.current.session = s;
        setSession(s);
        const restored = (s.questions ?? []).map(fromServer);
        live.current.items = restored;
        setItems(restored);
        await loadNext();
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 404) {
          try { localStorage.removeItem(PRACTICE_KEY); } catch { /* ignore */ }
          onReset();
          return;
        }
        if (e instanceof ApiError && e.code === "exam_in_progress" && typeof e.data?.session_id === "string") setExamId(e.data.session_id);
        setError(e instanceof Error ? e.message : "Could not start practice.");
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clocks. The limits are kept by the server; these only show them and tell the
  // server when a question's time is up, so the round can move on.
  useEffect(() => {
    if (finished) return; // no clock once the round has ended
    let last = performance.now();
    const timer = window.setInterval(() => {
      const t = performance.now();
      const elapsed = t - last;
      last = t;
      setNow(Date.now());
      const { items: list, index: i, finished: done } = live.current;
      if (done) return;
      const current = list[i];
      const s = live.current.session;
      if (current && (current.status === "open" || current.status === "failed")) {
        const timeMs = current.timeMs + elapsed;
        if (settings.timing === "question" && serverNow() >= current.servedAt + settings.seconds * 1000) {
          patch(i, { timeMs, status: "timeout" });
          if (s) void api(`/sessions/${s.id}/questions/${current.question.question_id}/timeout`, { body: {} }).catch(() => undefined);
        } else patch(i, { timeMs });
      }
      if (settings.timing === "round" && s?.deadline_at && serverNow() >= Date.parse(s.deadline_at)) void end("timeout");
    }, 250);
    return () => window.clearInterval(timer);
  }, [settings, startedAt, patch, end, finished]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [index, finished]);

  const submit = useCallback(async () => {
    const { items: list, index: i, session: s } = live.current;
    const item = list[i];
    if (!s || !item || !item.draft || !isComplete(item.question, item.draft)) return;
    if (item.status !== "open" && item.status !== "failed") return; // double click
    // A retry of the same answer reuses its id, so the server saves it once (rule 8).
    const clientAttemptId = item.status === "failed" && item.clientAttemptId ? item.clientAttemptId : crypto.randomUUID();
    patch(i, { status: "saving", clientAttemptId, error: undefined });
    try {
      const saved = await api<{ is_correct: boolean }>(`/sessions/${s.id}/answers`, {
        body: { question_id: item.question.question_id, client_attempt_id: clientAttemptId, response: item.draft, active_ms: Math.round(item.timeMs) },
      });
      patch(i, { status: "saved", isCorrect: saved.is_correct });
      const solution = await api<Solution>(`/sessions/${s.id}/questions/${item.question.question_id}/solution`).catch(() => null);
      patch(i, { solution });
    } catch (e) {
      if (e instanceof ApiError && e.code === "question_timed_out") {
        patch(i, { status: "timeout" });
        return;
      }
      if (e instanceof ApiError && e.code === "session_ended") {
        void end(live.current.session?.timing === "round" ? "timeout" : "finished"); // ended on the server
        return;
      }
      patch(i, {
        status: "failed",
        error: isNetworkError(e) ? "Not saved yet. Check your connection and retry." : (e as Error).message,
      });
    }
  }, [patch, end]);

  // One reason per wrong answer, or "was that a guess?" for a right one (D5). Saved on the
  // server so the Mistake Log can use it; a failure here never blocks the round.
  const saveNote = useCallback(async (i: number, note: AnswerNote) => {
    const { items: list, session: s } = live.current;
    const item = list[i];
    if (!s || !item) return;
    const before = item.note ?? { reason: null, guessed: null };
    const same = before.reason === note.reason && (before.guessed ?? false) === (note.guessed ?? false);
    if (same) return;
    patch(i, { note });
    await api(`/sessions/${s.id}/questions/${item.question.question_id}/reason`, {
      method: "PUT",
      body: item.isCorrect ? { guessed_correct: note.guessed } : { error_reason_code: note.reason },
    }).catch(() => patch(i, { note: before }));
  }, [patch]);

  const current = items[index];
  const submitted = items.filter(item => item.status === "saved").length;
  const correct = items.filter(item => item.isCorrect).length;
  const target = session ? session.target_count : settings.length === "unlimited" ? null : settings.length;
  const nowOnServer = now + offset;
  const roundLeft = session?.deadline_at ? Math.max(0, Date.parse(session.deadline_at) - nowOnServer) : 0;
  const questionLeft = current ? Math.max(0, current.servedAt + settings.seconds * 1000 - nowOnServer) : 0;
  const left = settings.timing === "round" ? roundLeft : questionLeft;
  const atLatest = index === items.length - 1;
  const canContinue = current && (current.status === "saved" || current.status === "timeout");
  const goOn = () => {
    if (!atLatest) { setIndex(index + 1); return; }
    if (target !== null && items.length >= target) void end("finished");
    else void loadNext();
  };

  if (finished)
    return (
      <div className={`${outline} [&&]:bg-surface`}>
        <main className="w-full max-w-290 my-0 mx-auto py-9 px-8 max-[700px]:py-6 max-[700px]:px-4">
          <header className="flex items-center justify-between gap-6 mb-6.5 [&_h1]:text-[clamp(25px,_3vw,_34px)] [&_h1]:font-semibold [&_h1]:tracking-[-1px] [&_h1]:my-1.5 [&_h1]:mx-0 [&_p]:text-[12px] [&_p]:text-muted [&_p]:m-0 [&_p]:leading-[1.6] max-[700px]:items-start max-[700px]:flex-col max-[700px]:gap-4">
            <div>
              <span className="text-[9px] tracking-[1.8px] font-semibold text-accent">YOUR ROUND, REVIEWED</span>
              <h1 ref={heading} tabIndex={-1}>{finished === "timeout" ? "Time’s up." : "Practice complete."}</h1>
              <p>
                {finished === "no_more"
                  ? "You have answered every available question in these topics. New questions are added over time."
                  : finished === "stopped"
                    ? "You ended this round."
                    : "One more round in the books."}{" "}
                {items.length > 0 && "Review your answers below."}
              </p>
            </div>
            <div className="flex gap-2.5 shrink-0">
              <Link href="/dashboard" className={secondaryButton}>Dashboard</Link>
              <button className={primaryButton} onClick={onReset}>
                Practice again
                <DiagnosticIcon name="arrow" />
              </button>
            </div>
          </header>
          <section
            className="grid grid-cols-4 border border-line rounded-[12px] mb-7 overflow-hidden [&_>_div]:p-5 [&_>_div]:border-r [&_>_div]:border-r-line [&_>_div:last-child]:border-r-0 [&_>_div:first-child]:bg-[color-mix(in_srgb,_var(--accent)_5%,_var(--surface))] [&_span]:block [&_span]:text-muted [&_span]:text-[11px] [&_span]:mb-2 [&_strong]:text-[28px] [&_strong]:font-semibold [&_strong]:tabular-nums [&_strong]:tracking-[-1px] [&_small]:text-[16px] [&_small]:font-normal [&_small]:text-muted max-[700px]:grid-cols-2 max-[700px]:[&_>_div]:p-4"
            aria-label="Round summary"
          >
            <div><span>Correct answers</span><strong>{correct}<small> / {items.length}</small></strong></div>
            <div><span>Accuracy · answered questions</span><strong>{submitted ? `${Math.round((correct / submitted) * 100)}%` : "—"}</strong></div>
            <div><span>Questions answered</span><strong>{submitted}<small> / {items.length}</small></strong></div>
            <div><span>Total round time</span><strong>{formatTime((endedAt ?? now) - startedAt)}</strong></div>
          </section>
          <p className="text-[11px] text-muted mb-4">Based on {submitted} answered question{submitted === 1 ? "" : "s"}.</p>
          {summary && <RoundReview summary={summary} />}
          {items.length > 0 && (
            <section aria-labelledby="review-title">
              <h2 id="review-title" className="text-[15px] font-semibold mb-3">Question review</h2>
              <div className="border border-line rounded-[12px] overflow-hidden">
                {items.map((item, i) => {
                  const status = item.status === "timeout" ? "Timed out" : item.status === "saved" ? (item.isCorrect ? "Correct" : "Incorrect") : "Not answered";
                  const extra = summary?.questions.find(q => q.question_id === item.question.question_id);
                  return (
                    <details key={item.question.question_id} className="[&:not(:first-child)]:border-t [&:not(:first-child)]:border-t-line [&_summary]:flex [&_summary]:items-center [&_summary]:gap-4 [&_summary]:py-3.5 [&_summary]:px-4.5 [&_summary]:cursor-pointer [&_summary]:list-none">
                      <summary>
                        <span className="text-muted text-[11px] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                        <span className="flex-1 min-w-0">
                          <strong className="block text-[12px] font-[550]">{typeName(item.question.question_type)}</strong>
                          <small className="block text-muted text-[10px] mt-[3px]">
                            {extra ? extra.skill_name : sectionName(item.question.section)}
                            {extra?.is_repeat && " · seen before (not counted in your skill stats)"}
                          </small>
                        </span>
                        <span className="rounded-[20px] py-[5px] px-[9px] text-[10px] text-muted bg-background whitespace-nowrap">{status}</span>
                        <span className="text-muted text-[11px] tabular-nums max-[700px]:hidden">{formatTime(item.timeMs)}</span>
                      </summary>
                      <div className="pt-1 pr-4.5 pb-4.5 pl-12 text-[12px] leading-[1.7] max-[700px]:px-3.5">
                        <p className="font-medium mb-3">{item.question.stem}</p>
                        <p><span className="text-muted">Your answer: </span>{item.status === "saved" ? describeAnswer(item.question, item.draft) : status}</p>
                        {item.solution && (
                          <p><span className="text-muted">Correct answer: </span>{describeAnswer(item.question, item.solution.correct_answer)}</p>
                        )}
                        {extra?.error_reason_code && (
                          <p><span className="text-muted">Your reason: </span>{reasonLabel(extra.error_reason_code)}</p>
                        )}
                        {extra?.guessed_correct && <p className="text-muted">You said this was a guess.</p>}
                        {extra && extra.earlier_attempts.length > 0 && (
                          <p>
                            <span className="text-muted">Earlier attempts: </span>
                            {extra.earlier_attempts
                              .map(a => `${a.is_correct ? "right" : "wrong"} on ${new Date(a.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`)
                              .join(", ")}
                          </p>
                        )}
                      </div>
                    </details>
                  );
                })}
              </div>
            </section>
          )}
        </main>
      </div>
    );

  if (!current)
    return (
      <div className={`${outline} grid place-items-center`}>
        <main className="text-center text-muted py-25 px-6 text-[14px]">
          <p role={error ? "alert" : "status"}>{error || "Finding your next question…"}</p>
          {error && (
            <div className="flex justify-center gap-3 mt-4">
              <button className={secondaryButton} onClick={onReset}>Back to setup</button>
              {examId && <Link className={primaryButton} href={`/exam/take?session=${examId}`}>Go to your exam</Link>}
              {session && !examId && <button className={primaryButton} onClick={() => void loadNext()}>Try again</button>}
            </div>
          )}
        </main>
      </div>
    );

  const locked = current.status !== "open" && current.status !== "failed";
  const storedChat = mentorChats.chats[current.question.question_id] ?? emptyChat;
  // Once answered or timed out the server closes the mentor; show that straight away.
  const mentorChat = locked
    ? {
        ...storedChat,
        available: false,
        closedText:
          current.status === "timeout"
            ? "Time ran out for this question. The solution is shown after an answer, so move on to the next question."
            : "You’ve answered this question. Open the solution below the question to see how it works.",
      }
    : storedChat;
  const mentor = mentorChat.open;

  return (
    <div className={`${outline} [&&]:flex [&&]:flex-col [&&]:min-h-dvh [&&]:p-6 max-[600px]:[&&]:p-3`}>
      <main className={`w-full max-w-310 m-auto ${mentor ? "min-[1200px]:pr-130" : ""}`}>
        <div className="border border-line rounded-[14px] bg-surface shadow-[0_8px_35px_var(--shadow)]">
          <div className="flex items-center gap-7 py-5 px-[25px] border-b border-b-line max-[600px]:p-4 max-[600px]:gap-[13px] max-[600px]:flex-wrap">
            <div className="mr-auto [&_strong]:block [&_strong]:text-[14px] [&_strong]:font-semibold [&_>_span]:block [&_>_span]:mt-[5px] [&_>_span]:text-[10px] [&_>_span]:text-muted max-[600px]:w-full">
              <strong>GMAT Practice</strong>
              <span>
                {target === null ? "Unlimited" : `${target} questions`} · {roundLabel(session)}
              </span>
            </div>
            <div
              className={`flex items-center gap-3 py-2.5 px-4 border border-line rounded-[8px] bg-background [&_>_svg]:text-accent [&_div_>_span]:block [&_div_>_span]:text-[9px] [&_div_>_span]:text-muted [&_strong]:font-mono [&_strong]:text-[21px] [&_strong]:font-medium [&_strong]:tabular-nums max-[600px]:mr-auto ${settings.timing !== "untimed" && left <= 30000 ? "[&&]:text-danger [&&]:border-danger [&&]:[&_>_svg]:text-inherit" : ""}`}
              role="timer"
            >
              <DiagnosticIcon name="clock" />
              <div>
                <span>{settings.timing === "untimed" ? "Time elapsed" : settings.timing === "question" ? "Question time remaining" : "Round time remaining"}</span>
                <strong>{formatTime(settings.timing === "untimed" ? now - startedAt : left)}</strong>
              </div>
            </div>
            <button className={dangerButton} onClick={() => setConfirmEnd(true)}>End Practice</button>
          </div>
          <div className="grid grid-cols-[235px_1fr] max-[900px]:grid-cols-[190px_1fr] max-[600px]:flex max-[600px]:flex-col">
            <aside className="py-[25px] px-5.5 border-r border-r-line max-[900px]:py-[23px] max-[900px]:px-4 max-[600px]:border-r-0 max-[600px]:border-b max-[600px]:border-b-line max-[600px]:py-5 max-[600px]:px-4" aria-label="Question navigation">
              <div className="[&_h2]:text-[13px] [&_h2]:font-semibold [&_h2]:mt-0 [&_h2]:mx-0 [&_h2]:mb-1.5 [&_>_span]:text-muted [&_>_span]:text-[10px] max-[600px]:flex max-[600px]:justify-between max-[600px]:items-center">
                <h2>Questions</h2>
                <span>{submitted} / {target ?? items.length} submitted</span>
              </div>
              <div className="grid grid-cols-5 gap-2 mt-5.5 max-[900px]:grid-cols-3 max-[600px]:grid-cols-5">
                {items.map((item, i) => (
                  <button
                    key={item.question.question_id}
                    onClick={() => setIndex(i)}
                    aria-label={`Question ${i + 1}, ${item.status === "saved" ? "submitted" : item.status === "timeout" ? "timed out" : item.status === "failed" ? "not saved" : "not submitted"}`}
                    aria-current={i === index ? "step" : undefined}
                    className={`aspect-square border border-line bg-background text-muted rounded-[6px] p-0 text-[11px]! hover:border-accent max-[600px]:h-9 max-[600px]:aspect-auto ${item.status === "saved" ? "[&&]:text-white [&&]:border-complete [&&]:bg-complete" : ""} ${item.status === "timeout" || item.status === "failed" ? "[&&]:border-danger [&&]:text-danger" : ""} ${i === index ? "[&&&]:border-2 [&&&]:border-question-current" : ""}`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <div className="flex items-start gap-2 border-t border-t-line mt-[25px] pt-[17px] text-muted [&_svg]:shrink-0 [&_svg]:w-[13px] [&_svg]:h-[13px] [&_svg]:mt-[3px] [&_p]:text-[10px] [&_p]:leading-[1.8] [&_p]:m-0 max-[600px]:hidden">
                <DiagnosticIcon name="lock" />
                <p>Once submitted, an answer is final. New questions come first; if a skill runs out, you may see one you answered before.</p>
              </div>
            </aside>
            <section className="pt-7.5 px-8.5 pb-5.5 min-w-0 max-[900px]:pt-6.5 max-[900px]:px-[23px] max-[600px]:py-[23px] max-[600px]:px-[17px]" aria-labelledby="practice-question">
              <QuestionView
                key={`question-${current.question.question_id}`}
                ref={heading}
                headingId="practice-question"
                question={current.question}
                value={current.draft}
                onChange={value => patch(index, { draft: value })}
                locked={locked}
                position={index + 1}
                total={target}
              />
              {!locked && (
                <div className="flex items-center justify-between gap-4.5 mt-6 mx-0 mb-7 [&_>_p]:flex [&_>_p]:gap-[7px] [&_>_p]:items-center [&_>_p]:text-[10px] [&_>_p]:text-muted [&_>_p]:m-0 [&_svg]:shrink-0 [&_svg]:w-3.5 [&_svg]:h-3.5 max-[900px]:items-start max-[900px]:flex-col">
                  <p role="status" className={current.status === "failed" ? "[&&]:text-danger" : ""}>
                    <DiagnosticIcon name="check" />
                    {current.status === "failed" ? current.error : "You can change your selection before submitting."}
                  </p>
                  <button className={primaryButton} disabled={!isComplete(current.question, current.draft)} onClick={() => void submit()}>
                    {current.status === "failed" ? "Retry saving" : "Submit answer"}
                    <DiagnosticIcon name="check" />
                  </button>
                </div>
              )}
              {current.status === "saving" && <p role="status" className="text-[11px] text-muted mt-6 mb-7">Saving your answer…</p>}
              {current.status === "timeout" && (
                <div className="flex items-center justify-between gap-4 mt-6 mb-7">
                  <p role="status" className="text-[11px] text-danger m-0">Time ran out for this question.</p>
                  <button className={primaryButton} onClick={goOn}>Next question <DiagnosticIcon name="arrow" /></button>
                </div>
              )}
              {current.status === "saved" && current.isCorrect !== undefined && (
                <AnswerFeedback
                  key={`feedback-${current.question.question_id}`}
                  correct={current.isCorrect}
                  answer={current.solution ? describeAnswer(current.question, current.solution.correct_answer) : current.solution === null ? "Not available right now." : "Loading…"}
                  explanation={current.solution ? { steps: current.solution.steps, text: current.solution.explanation, trap: current.solution.your_choice_rationale } : null}
                  note={current.note ?? null}
                  lastQuestion={target !== null && items.length >= target && atLatest}
                  onContinue={note => {
                    if (note) void saveNote(index, note);
                    goOn();
                  }}
                />
              )}
              <div className="mb-6 flex flex-wrap items-center gap-3">
                <button
                  className="inline-flex items-center gap-2 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs font-semibold text-accent transition-colors hover:border-accent/40 hover:bg-accent/10 aria-expanded:bg-accent/10 motion-reduce:transition-none"
                  ref={mentorButton}
                  type="button"
                  aria-expanded={mentor}
                  aria-controls="ai-mentor-panel"
                  onClick={() => mentorChats.toggle(current.question.question_id)}
                >
                  AI mentor
                </button>
                <span className="text-[11px] text-muted">Stuck? Let’s work through it together.</span>
              </div>
              <div className="flex items-center justify-between gap-3.5 pt-[21px] border-t border-t-line [&_>_span]:text-[10px] [&_>_span]:text-muted">
                <button className={secondaryButton} disabled={index === 0} onClick={() => setIndex(index - 1)}>← Previous</button>
                <span>{index + 1} of {target ?? items.length} questions</span>
                <button className={secondaryButton} disabled={!canContinue || loading} onClick={goOn}>
                  Next <DiagnosticIcon name="arrow" />
                </button>
              </div>
              {error && <p role="alert" className="text-[11px] text-danger mt-3">{error}</p>}
            </section>
          </div>
        </div>
        <p className="text-center text-muted text-[10px] leading-[1.8] mt-[19px]">
          Your answers are saved as you go. If you reload, the round picks up where you left off.
        </p>
      </main>
      {confirmEnd && (
        <DiagnosticModal titleId="practice-end-title" onClose={() => setConfirmEnd(false)}>
          <h2 id="practice-end-title">Ready to finish?</h2>
          <p>You’ve submitted {submitted} answers. Unsubmitted selections won’t count.</p>
          <div className="flex justify-end gap-3 mt-6.5">
            <button className={secondaryButton} onClick={() => setConfirmEnd(false)}>Keep going</button>
            <button className={dangerButton} onClick={() => { setConfirmEnd(false); void end("stopped"); }}>End Practice</button>
          </div>
        </DiagnosticModal>
      )}
      <AiMentor
        key={current.question.question_id}
        open={mentor && !confirmEnd}
        topic={typeName(current.question.question_type)}
        question={current.question.stem}
        timed={settings.timing !== "untimed"}
        onClose={() => {
          mentorChats.updateChat(current.question.question_id, chat => ({ ...chat, open: false }));
          mentorButton.current?.focus();
        }}
        chat={mentorChat}
        onDraftChange={draft => mentorChats.updateChat(current.question.question_id, chat => ({ ...chat, draft }))}
        onSend={message => void mentorChats.send(current.question.question_id, message)}
        onReport={messageId => void mentorChats.report(current.question.question_id, messageId)}
      />
    </div>
  );
}
