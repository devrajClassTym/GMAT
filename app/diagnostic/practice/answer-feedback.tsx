"use client";

import { useState } from "react";
import reasons from "./data/mistake-reasons.json";

/** What the student said about this answer: one reason when wrong (D5), "a guess?" when right. */
export type AnswerNote = { reason: string | null; guessed: boolean | null };

export function AnswerFeedback({
  correct,
  answer,
  note,
  onContinue,
  lastQuestion,
  explanation,
}: {
  correct: boolean;
  answer: string;
  note: AnswerNote | null;
  /** Called with the student's note, or nothing when they skip it. */
  onContinue: (note?: AnswerNote) => void;
  lastQuestion: boolean;
  /** Worked solution from the server, shown only after the answer was submitted. */
  explanation?: { steps: string[]; text: string | null; trap: string | null } | null;
}) {
  const [reason, setReason] = useState<string | null>(note?.reason ?? null);
  const [guessed, setGuessed] = useState<boolean>(note?.guessed ?? false);
  return (
    <section className="mb-4 mt-4 rounded-xl border border-line bg-background p-3.5" aria-label="Answer feedback">
      <div className="flex items-start justify-between gap-3">
        <div role="status" className="min-w-0">
          <p className={`text-xs font-semibold ${correct ? "text-emerald-700 dark:text-emerald-400" : "text-accent"}`}>
            {correct ? "✓ Correct! Nice work." : "Not quite — let’s learn from this."}
          </p>
          <p className="mt-1 text-xs leading-relaxed"><span className="font-semibold">Correct answer: </span>{answer}</p>
        </div>
        {!correct && <button type="button" onClick={() => onContinue()} className="shrink-0 rounded-md px-2 py-1 text-xs text-muted hover:bg-surface hover:text-foreground">Skip →</button>}
      </div>
      {explanation && (explanation.trap || explanation.steps.length > 0 || explanation.text) && (
        <details className="mt-3 text-xs leading-relaxed" open={!correct}>
          <summary className="cursor-pointer font-semibold">How to solve it</summary>
          {explanation.trap && <p className="mt-2"><span className="font-semibold">Why your choice is tempting: </span>{explanation.trap}</p>}
          {explanation.steps.length > 0 && (
            <ol className="mt-2 list-decimal pl-5 grid gap-1">
              {explanation.steps.map((step, i) => <li key={i}>{step}</li>)}
            </ol>
          )}
          {explanation.text && <p className="mt-2">{explanation.text}</p>}
        </details>
      )}
      {!correct && (
        <fieldset className="mt-3 min-w-0 border-0 p-0">
          <legend className="text-xs font-semibold">Why did you go wrong? <span className="font-normal text-muted">(optional, pick one)</span></legend>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {reasons.map((r) => (
              <label key={r.id} className="flex cursor-pointer items-start gap-2 rounded-md border border-line bg-surface px-2.5 py-2 text-[11px] leading-snug has-checked:border-accent/40 has-checked:bg-accent/5">
                <input type="radio" name="mistake-reason" checked={reason === r.id} onChange={() => setReason(r.id)} className="size-3.5 shrink-0 accent-accent" />
                {r.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {correct && (
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-[11px] text-muted">
          <input type="checkbox" checked={guessed} onChange={(e) => setGuessed(e.target.checked)} className="size-3.5 accent-accent" />
          Was that a guess? <span className="text-muted">(optional)</span>
        </label>
      )}
      <div className="mt-3 flex justify-end">
        <button type="button" onClick={() => onContinue(correct ? { reason: null, guessed } : { reason, guessed: null })} className="rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-button-text hover:opacity-90">
          {correct ? (lastQuestion ? "Finish practice" : "Next question") : "Save and go ahead"} →
        </button>
      </div>
    </section>
  );
}
