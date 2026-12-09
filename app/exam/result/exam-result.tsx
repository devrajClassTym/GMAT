"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { minutesOf, type ExamItem, type ExamResult, type ExamSession } from "../../../lib/exam";
import type { Solution as BaseSolution } from "../../../lib/dashboard";
import type { AnswerValue } from "../../../lib/question";

type Solution = BaseSolution & { correct_answer?: AnswerValue };
import { describeAnswer, typeName } from "../../../lib/question";
import { QuestionView } from "../../components/question-view";
import { DiagnosticHeader, DiagnosticIcon } from "../../diagnostic/ui";
import reasons from "../../diagnostic/practice/data/mistake-reasons.json";

const PAGE =
  "min-h-svh text-foreground bg-background [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50 [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-focus [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-4 [&_input:focus-visible]:outline-3 [&_input:focus-visible]:outline-focus [&_input:focus-visible]:outline-offset-4";
const CARD = "border border-line rounded-[14px] bg-surface p-6 max-[600px]:p-4";
const PRIMARY =
  "inline-flex items-center justify-center gap-3 bg-accent text-button-text border border-transparent py-[11px] px-[17px] rounded-[7px] text-[12px] font-[550] [&_svg]:w-4 [&_svg]:h-4";
const SECONDARY = "inline-flex items-center justify-center gap-2 border border-line bg-surface py-2 px-3 text-[11px] rounded-[6px]";

type Note = { error_reason_code: string | null; guessed_correct: boolean | null };

/** FR-044: result, skills with "based on N", follow-up practice, and every question with its solution. */
export function ExamResultScreen() {
  const sessionId = useSearchParams().get("session") ?? "";
  const [result, setResult] = useState<ExamResult | null>(null);
  const [session, setSession] = useState<ExamSession | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const [r, s] = await Promise.all([
        api<ExamResult>(`/sessions/${encodeURIComponent(sessionId)}/exam-result`),
        api<ExamSession>(`/sessions/${encodeURIComponent(sessionId)}`),
      ]);
      setResult(r);
      setSession(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your result.");
    }
  }, [sessionId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    void load();
  }, [load]);

  if (!result || !session) {
    return (
      <div className={PAGE}>
        <DiagnosticHeader label="EXAM RESULT" />
        <main className="text-center text-muted py-25 px-6 text-[14px]" role="status">
          {error || "Loading your result…"}
          {error && <div className="mt-4"><button type="button" className={SECONDARY} onClick={() => void load()}>Try again</button></div>}
        </main>
      </div>
    );
  }

  const items = new Map(session.questions.map((q) => [q.question.question_id, q]));
  const stats = [
    { label: "Correct", value: `${result.correct} of ${result.total}` },
    { label: "Answered", value: `${result.answered}` },
    { label: "Not answered", value: `${result.unanswered}` },
    {
      label: "Time used",
      value: result.time_used_ms === null ? "–" : `${minutesOf(result.time_used_ms)} of ${Math.round((result.time_limit_seconds ?? 0) / 60)}`,
    },
  ];

  return (
    <div className={PAGE}>
      <DiagnosticHeader label="EXAM RESULT" />
      <main className="max-w-250 m-auto pt-10 px-10 pb-17.5 grid gap-6 max-[900px]:px-6 max-[600px]:px-4 max-[600px]:pt-7">
        <header>
          <span className="text-[9px] tracking-[1.8px] font-semibold text-accent">{result.label.toUpperCase()} · {result.section_name.toUpperCase()}</span>
          <h1 className="text-[clamp(25px,_3vw,_34px)] font-[550] tracking-[-1px] leading-[1.2] mt-3 mb-2.5">
            {result.ended_by === "time_up" ? "Time ran out. Here is how it went." : "Exam submitted. Here is how it went."}
          </h1>
          <p className="text-[12px] text-muted m-0 leading-[1.7]">{result.note}</p>
        </header>

        <section className={CARD} aria-label="Result">
          <dl className="grid grid-cols-4 gap-4 m-0 max-[700px]:grid-cols-2">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="text-[10px] text-muted">{s.label}</dt>
                <dd className="m-0 mt-1 text-[22px] font-semibold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-[11px] text-muted mt-4 mb-0">Unanswered questions count as not answered and are left out of your skill numbers.</p>
        </section>

        <section className={CARD} aria-labelledby="skills-title">
          <h2 id="skills-title" className="text-[16px] font-semibold m-0 mb-4">Skills in this exam</h2>
          <table className="w-full border-collapse text-[12px] [&_th]:text-left [&_th]:font-semibold [&_th]:text-muted [&_th]:text-[10px] [&_th]:pb-2 [&_td]:py-2.5 [&_td]:border-t [&_td]:border-line">
            <thead><tr><th scope="col">Skill</th><th scope="col">Right</th><th scope="col">Evidence</th></tr></thead>
            <tbody>
              {result.skills.map((s) => (
                <tr key={s.skill_id}>
                  <td>{s.name}</td>
                  <td className="tabular-nums">{s.based_on ? `${s.correct} of ${s.based_on}` : "–"}</td>
                  <td className="text-muted">
                    {s.enough_data ? `Based on ${s.based_on} questions` : `Not enough data (based on ${s.based_on} question${s.based_on === 1 ? "" : "s"})`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={`${CARD} flex items-center gap-5 flex-wrap`} aria-labelledby="next-title">
          <div className="mr-auto">
            <h2 id="next-title" className="text-[16px] font-semibold m-0">What to do next</h2>
            <p className="text-[12px] text-muted m-0 mt-1">
              {result.follow_up?.text ?? "No skill stood out as weak in this exam. Keep stretching with mixed practice."}
            </p>
          </div>
          <Link className={PRIMARY} href={result.follow_up?.practice_href ?? "/diagnostic/practice"}>
            {result.follow_up ? `Practise ${result.follow_up.name}` : "Start practice"} <DiagnosticIcon name="arrow" />
          </Link>
          <Link className={SECONDARY} href="/dashboard">Go to dashboard</Link>
        </section>

        <section className={CARD} aria-labelledby="questions-title">
          <h2 id="questions-title" className="text-[16px] font-semibold m-0 mb-1">Review every question</h2>
          <p className="text-[12px] text-muted m-0 mb-4">Open a question to see your answer and the solution. For a wrong answer, you can note why you missed it.</p>
          <ol className="m-0 p-0 list-none grid gap-2">
            {result.questions.map((q) => {
              const item = items.get(q.question_id);
              const status = !q.answered ? "Not answered" : q.is_correct ? "Correct" : "Wrong";
              const tone = !q.answered ? "text-muted border-line" : q.is_correct ? "text-complete border-complete" : "text-danger border-danger";
              const isOpen = open === q.question_id;
              return (
                <li key={q.question_id} className="border border-line rounded-[10px]">
                  <button
                    type="button"
                    className="w-full flex items-center gap-3 py-3 px-4 text-left text-[12px] flex-wrap"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : q.question_id)}
                  >
                    <strong className="w-8">Q{q.position}</strong>
                    <span className="mr-auto">{q.skill_name} <span className="text-muted">· {typeName(q.question_type)}</span></span>
                    {q.flagged && <span className="text-accent text-[11px]">★ review later</span>}
                    {q.active_ms !== null && <span className="text-muted text-[11px] tabular-nums">{Math.round(q.active_ms / 1000)}s</span>}
                    <span className={`border rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone}`}>{status}</span>
                  </button>
                  {isOpen && item && <QuestionReview sessionId={sessionId} item={item} correct={q.is_correct} initial={q.reason} onSaved={(note) => setResult((r) => r && { ...r, questions: r.questions.map((x) => (x.question_id === q.question_id ? { ...x, reason: note } : x)) })} />}
                </li>
              );
            })}
          </ol>
        </section>
      </main>
    </div>
  );
}

function QuestionReview({
  sessionId,
  item,
  correct,
  initial,
  onSaved,
}: {
  sessionId: string;
  item: ExamItem;
  correct: boolean | null;
  initial: Note | null;
  onSaved: (note: Note) => void;
}) {
  const id = item.question.question_id;
  const [solution, setSolution] = useState<Solution | "loading" | "failed" | null>(null);
  const [reason, setReason] = useState<string | null>(initial?.error_reason_code ?? null);
  const [guessed, setGuessed] = useState<boolean>(initial?.guessed_correct ?? false);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "failed">("idle");

  useEffect(() => {
    if (!item.answer) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on open
    setSolution("loading");
    api<Solution>(`/sessions/${sessionId}/questions/${encodeURIComponent(id)}/solution`)
      .then((s) => { if (!cancelled) setSolution(s); })
      .catch(() => { if (!cancelled) setSolution("failed"); });
    return () => { cancelled = true; };
  }, [id, item.answer, sessionId]);

  async function saveNote(note: Note) {
    setSaving("saving");
    try {
      await api(`/sessions/${sessionId}/questions/${encodeURIComponent(id)}/reason`, { method: "PUT", body: note });
      setSaving("saved");
      onSaved(note);
    } catch {
      setSaving("failed");
    }
  }

  return (
    <div className="border-t border-line p-4 grid gap-4">
      <QuestionView question={item.question} value={item.answer?.response ?? null} onChange={() => {}} locked position={item.position} total={null} headingId={`review-${id}`} />
      <p className="text-[12px] m-0"><strong>Your answer: </strong>{describeAnswer(item.question, item.answer?.response ?? null)}</p>
      {!item.answer && <p className="text-[12px] text-muted m-0">You did not answer this one, so there is no solution to compare with. Practise it later to see the solution.</p>}
      {solution === "loading" && <p className="text-[12px] m-0" role="status">Loading the solution…</p>}
      {solution === "failed" && <p className="text-[12px] text-danger m-0" role="alert">Could not load the solution. Close and open the question to try again.</p>}
      {solution && typeof solution === "object" && (
        <div className="text-[12px] leading-[1.8] bg-background border border-line rounded-[8px] p-4">
          {solution.correct_answer && <p className="m-0 mb-2"><strong>Correct answer: </strong>{describeAnswer(item.question, solution.correct_answer)}</p>}
          {solution.your_choice_rationale && <p className="m-0 mb-2"><strong>Why your choice is tempting: </strong>{solution.your_choice_rationale}</p>}
          {solution.steps.length > 0 && <ol className="m-0 pl-5 grid gap-1">{solution.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>}
          {solution.explanation && <p className="mt-2 mb-0">{solution.explanation}</p>}
        </div>
      )}
      {item.answer && correct === false && (
        <fieldset className="m-0 p-0 border-0 min-w-0">
          <legend className="text-[12px] font-semibold">Why did you miss it? <span className="font-normal text-muted">(optional, pick one)</span></legend>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {reasons.map((r) => (
              <label key={r.id} className="flex items-start gap-2 rounded-md border border-line bg-surface px-2.5 py-2 text-[11px] leading-snug cursor-pointer has-checked:border-accent">
                <input type="radio" name={`reason-${id}`} checked={reason === r.id} onChange={() => setReason(r.id)} className="size-3.5 shrink-0 accent-accent" />
                {r.label}
              </label>
            ))}
          </div>
          <div className="flex items-center gap-3 mt-3">
            <button type="button" className={SECONDARY} disabled={!reason || saving === "saving"} onClick={() => void saveNote({ error_reason_code: reason, guessed_correct: null })}>Save reason</button>
            <span role="status" className={`text-[11px] ${saving === "failed" ? "text-danger" : "text-muted"}`}>
              {saving === "saving" ? "Saving…" : saving === "saved" ? "Saved." : saving === "failed" ? "Not saved. Try again." : ""}
            </span>
          </div>
        </fieldset>
      )}
      {item.answer && correct === true && (
        <label className="flex w-fit items-center gap-2 text-[11px] text-muted cursor-pointer">
          <input
            type="checkbox"
            checked={guessed}
            onChange={(e) => { setGuessed(e.target.checked); void saveNote({ error_reason_code: null, guessed_correct: e.target.checked }); }}
            className="size-3.5 accent-accent"
          />
          Was that a guess? <span>(optional)</span>
          {saving === "failed" && <span className="text-danger">Not saved.</span>}
        </label>
      )}
    </div>
  );
}
