"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { QuestionView } from "../../components/question-view";
import { sectionName } from "../../../lib/question";
import { formatTime } from "../../diagnostic/attempt";
import { DiagnosticHeader, DiagnosticIcon } from "../../diagnostic/ui";
import { DiagnosticModal } from "../../diagnostic/modal";
import { guardExamExit } from "../exit-guard";
import { useExam } from "./use-exam";

const PAGE =
  "min-h-svh text-foreground bg-background [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50 [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-focus [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-4 [&_input:focus-visible]:outline-3 [&_input:focus-visible]:outline-focus [&_input:focus-visible]:outline-offset-4";
const SECONDARY =
  "inline-flex items-center justify-center gap-3 border border-line text-foreground bg-surface py-[11px] px-3.5 text-[11px]! rounded-[6px] [&_svg]:w-[15px] [&_svg]:h-[15px] max-[600px]:py-2.5 max-[600px]:px-3";
const PRIMARY =
  "inline-flex items-center justify-center gap-3 bg-accent text-button-text border border-transparent py-[11px] px-[17px] rounded-[7px] text-[12px]! font-[550]! [&_svg]:w-4 [&_svg]:h-4";

/** Screen 9: one section exam, restricted (no mentor, hints or feedback), on the server's clock. */
export function ExamRun() {
  const sessionId = useSearchParams().get("session") ?? "";
  const exam = useExam(sessionId);
  const [review, setReview] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  // Leaving asks first; answers are saved, but the clock keeps running.
  useEffect(() => {
    if (!exam.ready || exam.ending) return;
    return guardExamExit();
  }, [exam.ready, exam.ending]);

  if (!exam.ready || !exam.current || !exam.session) {
    return (
      <div className={PAGE}>
        <DiagnosticHeader label="EXAM MODE" />
        <main className="text-center text-muted py-25 px-6 text-[14px]" role="status">
          {exam.error || "Opening your exam…"}
        </main>
      </div>
    );
  }

  const { items, index, current, picks, saves, remainingMs: left } = exam;
  const total = items.length;
  const id = current.question.question_id;
  const pick = picks[id] ?? { response: null, flagged: false };
  const answered = items.filter((q) => picks[q.question.question_id]?.response).length;
  const flagged = items.filter((q) => picks[q.question.question_id]?.flagged).length;
  const unsaved = items.filter((q) => saves[q.question.question_id] === "failed").length;
  const ended = exam.ending || left === 0;
  const section = exam.session.sections?.[0] ?? current.question.section;
  const save = saves[id];
  const lowTime = left <= 5 * 60_000;

  function goTo(to: number) {
    exam.goTo(to);
    heading.current?.focus({ preventScroll: true });
  }

  return (
    <div className={PAGE}>
      <DiagnosticHeader label="EXAM MODE" />
      <main className="max-w-330 pt-8 px-10 pb-17.5 m-auto max-[900px]:px-6 max-[600px]:px-4 max-[600px]:pt-6">
        {exam.error && <p role="alert" className="border border-danger bg-surface text-danger py-3 px-4 text-[12px] rounded-[7px] mb-4">{exam.error}</p>}
        <div className="border border-line rounded-[14px] bg-surface shadow-[0_8px_35px_var(--shadow)]">
          <div className="py-5 px-[25px] border-b border-b-line max-[600px]:p-4">
            <div className="flex items-center gap-5 flex-wrap">
              <div className="mr-auto">
                <strong className="block text-[14px] font-semibold">{exam.session.label ?? "Custom practice exam"} · {sectionName(section)}</strong>
                <span className="block mt-[5px] text-[10px] text-muted">{total} questions · official section timing · not adaptive</span>
              </div>
              <div
                className={`flex items-center gap-3 py-2.5 px-4 border rounded-[8px] bg-background ${lowTime ? "border-danger text-danger" : "border-line [&_svg]:text-accent"}`}
                role="timer"
                aria-label={`Time remaining: ${formatTime(left)}`}
              >
                <DiagnosticIcon name="clock" />
                <div>
                  <span className="block text-[9px] text-muted">Time remaining</span>
                  <strong className="font-mono text-[21px] font-medium tabular-nums">{formatTime(left)}</strong>
                </div>
              </div>
              <button type="button" className={PRIMARY} disabled={ended} onClick={() => setReview(true)}>
                Review and submit
              </button>
            </div>
            <div className="h-1 bg-line mt-4 rounded-[3px] overflow-hidden" aria-hidden="true">
              <span className="block h-full bg-accent transition-[width] duration-200" style={{ width: `${(answered / total) * 100}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-[235px_1fr] max-[900px]:grid-cols-[190px_1fr] max-[600px]:flex max-[600px]:flex-col">
            <aside className="py-[25px] px-5.5 border-r border-r-line max-[600px]:border-r-0 max-[600px]:border-b max-[600px]:border-b-line max-[600px]:py-5 max-[600px]:px-4" aria-label="Question navigation">
              <div className="flex justify-between items-baseline">
                <h2 className="text-[13px] font-semibold m-0">Questions</h2>
                <span className="text-muted text-[10px]">{answered} / {total} answered</span>
              </div>
              <div className="grid grid-cols-5 gap-2 mt-5 max-[900px]:grid-cols-4 max-[600px]:grid-cols-6">
                {items.map((item, i) => {
                  const p = picks[item.question.question_id];
                  const failed = saves[item.question.question_id] === "failed";
                  return (
                    <button
                      key={item.question.question_id}
                      type="button"
                      disabled={ended}
                      aria-current={i === index ? "step" : undefined}
                      aria-label={`Question ${i + 1}, ${p?.response ? "answered" : "not answered"}${p?.flagged ? ", marked review later" : ""}${failed ? ", not saved" : ""}`}
                      onClick={() => goTo(i)}
                      className={`relative aspect-square border rounded-[6px] p-0 text-[11px]! max-[600px]:h-9 max-[600px]:aspect-auto ${p?.response ? "bg-complete border-complete text-white" : "bg-background border-line text-muted"} ${failed ? "border-danger! text-danger!" : ""} ${i === index ? "outline-2 outline-question-current outline-offset-1" : ""}`}
                    >
                      {String(i + 1).padStart(2, "0")}
                      {p?.flagged && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-accent border border-surface" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <div className="grid gap-[11px] mt-6 text-muted text-[10px] max-[600px]:flex max-[600px]:flex-wrap max-[600px]:gap-3">
                <span className="flex gap-2 items-center"><i className="w-2.5 h-2.5 rounded-[3px] bg-complete" />Answered</span>
                <span className="flex gap-2 items-center"><i className="w-2.5 h-2.5 rounded-[3px] border border-line bg-background" />Not answered</span>
                <span className="flex gap-2 items-center"><i className="w-2.5 h-2.5 rounded-full bg-accent" />Review later</span>
              </div>
              <p className="border-t border-t-line mt-6 pt-4 text-[10px] leading-[1.8] text-muted m-0 max-[600px]:hidden">
                Answers save as you pick them. You can change them until you submit.
              </p>
            </aside>

            <section className="pt-7 px-8.5 pb-5.5 min-w-0 max-[900px]:px-[23px] max-[600px]:px-[17px]" aria-labelledby="question-title">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  aria-pressed={pick.flagged}
                  disabled={ended}
                  onClick={exam.toggleFlag}
                  className={`text-[12px] py-1.5 px-3 rounded-[6px] border ${pick.flagged ? "border-accent text-accent bg-[color-mix(in_srgb,_var(--accent)_8%,_var(--surface))]" : "border-transparent text-muted hover:border-line"}`}
                >
                  {pick.flagged ? "★ Marked review later" : "☆ Review later"}
                </button>
              </div>
              <QuestionView
                key={id}
                ref={heading}
                question={current.question}
                value={pick.response}
                onChange={exam.choose}
                locked={ended}
                position={index + 1}
                total={total}
              />
              <div className="flex items-center justify-between gap-4 mt-5 mb-6 text-[10px] text-muted max-[600px]:flex-col max-[600px]:items-start">
                <p role="status" className={`m-0 flex items-center gap-2 ${save === "failed" ? "text-danger" : ""}`}>
                  {save === "saving" && "Saving…"}
                  {save === "saved" && pick.response && "Answer saved."}
                  {save === "saved" && !pick.response && "Saved."}
                  {save === "failed" && (
                    <>
                      Not saved yet. We keep trying.
                      <button type="button" className="underline" onClick={() => exam.retry(id)}>Retry now</button>
                    </>
                  )}
                  {!save && (pick.response ? "Answer saved." : "Pick an answer. It saves straight away.")}
                </p>
                {pick.response && !ended && (
                  <button type="button" className="underline text-muted" onClick={exam.clear}>Clear answer</button>
                )}
              </div>
              <div className="flex items-center justify-between gap-3.5 pt-[21px] border-t border-t-line">
                <button type="button" className={SECONDARY} disabled={index === 0 || ended} onClick={() => goTo(index - 1)}>
                  ← Previous
                </button>
                <span className="text-[10px] text-muted">{index + 1} of {total}</span>
                {index < total - 1 ? (
                  <button type="button" className={PRIMARY} disabled={ended} onClick={() => goTo(index + 1)}>
                    Next <DiagnosticIcon name="arrow" />
                  </button>
                ) : (
                  <button type="button" className={PRIMARY} disabled={ended} onClick={() => setReview(true)}>
                    Review and submit
                  </button>
                )}
              </div>
              <p className="text-center text-[11px] text-muted mt-5 mb-0">No AI hints or answer feedback during an active exam.</p>
            </section>
          </div>
        </div>
      </main>

      {exam.ending && (
        <DiagnosticModal titleId="ending-title">
          <h2 id="ending-title">{left === 0 ? "Time is up" : "Submitting your exam"}</h2>
          <p role="status">Saving your last answers and working out your result…</p>
        </DiagnosticModal>
      )}

      {review && !ended && (
        <DiagnosticModal titleId="review-title" descriptionId="review-description" onClose={() => setReview(false)}>
          <h2 id="review-title">Review before you submit</h2>
          <p id="review-description">
            {answered} of {total} answered{total - answered ? `, ${total - answered} not answered` : ""}{flagged ? `, ${flagged} marked review later` : ""}.
            {" "}{formatTime(left)} left. After you submit you cannot change answers.
          </p>
          {unsaved > 0 && <p className="text-danger!">{unsaved} answer{unsaved > 1 ? "s are" : " is"} not saved yet. We try again when you submit.</p>}
          {(total - answered > 0 || flagged > 0) && (
            <div className="flex flex-wrap gap-2 mt-3">
              {items.map((item, i) => {
                const p = picks[item.question.question_id];
                if (p?.response && !p.flagged) return null;
                return (
                  <button
                    key={item.question.question_id}
                    type="button"
                    className={SECONDARY}
                    onClick={() => { setReview(false); goTo(i); }}
                  >
                    Q{i + 1} {p?.response ? "★" : "· not answered"}
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex justify-end gap-3 mt-6.5">
            <button type="button" className={SECONDARY} onClick={() => setReview(false)}>Keep going</button>
            <button type="button" className={PRIMARY} onClick={() => { setReview(false); void exam.finish(); }}>Submit exam</button>
          </div>
        </DiagnosticModal>
      )}
    </div>
  );
}
