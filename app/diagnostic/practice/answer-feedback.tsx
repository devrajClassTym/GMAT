"use client";

import { useState } from "react";
import reasons from "./data/mistake-reasons.json";

export function AnswerFeedback({
  correct,
  answer,
  selectedReasons,
  onContinue,
  lastQuestion,
  explanation,
}: {
  correct: boolean;
  answer: string;
  selectedReasons: string[];
  onContinue: (reasons?: string[]) => void;
  lastQuestion: boolean;
  /** Worked solution from the server, shown only after the answer was submitted. */
  explanation?: { steps: string[]; text: string | null; trap: string | null } | null;
}) {
  const [draftReasons, setDraftReasons] = useState(selectedReasons);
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
          <legend className="text-xs font-semibold">Why did you go wrong? <span className="font-normal text-muted">(optional)</span></legend>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {reasons.map((reason) => (
              <label key={reason.id} className="flex cursor-pointer items-start gap-2 rounded-md border border-line bg-surface px-2.5 py-2 text-[11px] leading-snug has-checked:border-accent/40 has-checked:bg-accent/5">
                <input type="checkbox" checked={draftReasons.includes(reason.id)} onChange={() => setDraftReasons((selected) => selected.includes(reason.id) ? selected.filter((id) => id !== reason.id) : [...selected, reason.id])} className="size-3.5 shrink-0 accent-accent" />
                {reason.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="mt-3 flex justify-end">
        <button type="button" onClick={() => onContinue(correct ? undefined : draftReasons)} className="rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-button-text hover:opacity-90">
          {correct ? (lastQuestion ? "Finish practice" : "Next question") : "Save and go ahead"} →
        </button>
      </div>
    </section>
  );
}
