"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api } from "../../lib/api";
import { authDestination } from "../../lib/auth-redirect";
import { TARGET_SCORES, WEEKLY_STUDY_TIMES, type Onboarding, type WeeklyStudyTime } from "../../lib/diagnosis";
import { DiagnosticHeader, DiagnosticIcon } from "../diagnostic/ui";

const NOT_SURE = "not_sure";
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Three short questions after sign-up (FR-003). Each answer is saved as soon as
 * it is chosen, so a student who leaves comes back to what they already picked (FR-004).
 */
export function OnboardingForm() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Onboarding | null>(null);
  const [target, setTarget] = useState("");
  const [examDate, setExamDate] = useState("");
  const [weekly, setWeekly] = useState<WeeklyStudyTime | "">("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const next = () => authDestination(new URLSearchParams(window.location.search).get("next") ?? "/diagnostic/results");

  useEffect(() => {
    api<Onboarding>("/user/onboarding")
      .then((saved) => {
        if (saved.completed) { router.replace(next()); return; }
        setAnswers(saved);
        setTarget(saved.target_score === null ? "" : String(saved.target_score));
        setExamDate(saved.exam_date ?? "");
        setWeekly(saved.weekly_study_time ?? "");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load your answers."));
  }, [router]);

  // Save one answer straight away; a failure here is retried by the final Continue.
  const saveOne = (body: Record<string, unknown>) => { void api("/user/onboarding", { method: "PUT", body }).catch(() => undefined); };

  const targetValue = () => (target === "" || target === NOT_SURE ? null : Number(target));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    if (!weekly) { setError("Please choose how much time you can study each week."); return; }
    if (target === "") { setError("Please choose a target score, or “Not sure yet”."); return; }
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      await api("/user/onboarding", {
        method: "PUT",
        body: { target_score: targetValue(), exam_date: examDate || null, weekly_study_time: weekly, complete: true },
      });
      router.replace(next());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Please try again.");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="min-h-svh text-foreground bg-background [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-4 [&_select:focus-visible]:outline-3 [&_select:focus-visible]:outline-focus [&_input:focus-visible]:outline-3 [&_input:focus-visible]:outline-focus">
      <DiagnosticHeader label="ABOUT YOUR GOAL" />
      <main className="max-w-130 mx-auto pt-14 px-6 pb-16 max-[600px]:pt-9">
        <span className="text-[9px] tracking-[1.8px] font-semibold text-accent">THREE QUICK QUESTIONS</span>
        <h1 className="mt-4 mb-3 text-[clamp(26px,_4vw,_36px)] font-medium leading-[1.2] tracking-[-1.2px]">
          Before your results, tell us about your goal.
        </h1>
        <p className="text-muted text-[13px] leading-[1.8]">
          This helps us plan your practice. You can change it later.
        </p>
        {!answers && !error ? (
          <p className="text-muted text-[13px] mt-8" role="status">Loading…</p>
        ) : (
          <form
            onSubmit={submit}
            className="mt-8 grid gap-6 [&_label]:grid [&_label]:gap-2 [&_label]:text-[13px] [&_label]:font-semibold [&_select]:w-full [&_select]:p-3 [&_select]:rounded-[8px] [&_select]:border [&_select]:border-line [&_select]:bg-surface [&_select]:text-foreground [&_select]:text-[15px] [&_input]:w-full [&_input]:p-3 [&_input]:rounded-[8px] [&_input]:border [&_input]:border-line [&_input]:bg-surface [&_input]:text-foreground [&_input]:text-[15px]"
            aria-busy={saving}
          >
            <label>
              Target GMAT Focus score
              <select
                value={target}
                required
                onChange={(e) => {
                  setTarget(e.target.value);
                  saveOne({ target_score: e.target.value === NOT_SURE ? null : Number(e.target.value) });
                }}
              >
                <option value="" disabled>Choose a score</option>
                <option value={NOT_SURE}>Not sure yet</option>
                {TARGET_SCORES.map((score) => (
                  <option key={score} value={score}>{score}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Exam date <span className="text-muted font-normal">(optional)</span></span>
              <input
                type="date"
                min={today()}
                value={examDate}
                onChange={(e) => {
                  setExamDate(e.target.value);
                  if (e.target.value === "" || /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) saveOne({ exam_date: e.target.value || null });
                }}
              />
            </label>

            <fieldset className="border-0 p-0 m-0 grid gap-2">
              <legend className="text-[13px] font-semibold mb-2">How much time can you study each week?</legend>
              <div className="grid grid-cols-2 gap-2.5 max-[480px]:grid-cols-1">
                {WEEKLY_STUDY_TIMES.map((option) => (
                  <label
                    key={option.value}
                    className="[&&]:flex [&&]:items-center [&&]:gap-2.5 [&&]:font-normal border border-line rounded-[8px] p-3 cursor-pointer bg-surface has-[:checked]:border-accent has-[:checked]:text-accent"
                  >
                    <input
                      type="radio"
                      name="weekly"
                      value={option.value}
                      checked={weekly === option.value}
                      className="[&&]:w-auto accent-[var(--accent)]"
                      onChange={() => {
                        setWeekly(option.value);
                        saveOne({ weekly_study_time: option.value });
                      }}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            {error && <p className="text-danger text-[13px]" role="alert">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-[13px] bg-accent text-button-text border border-transparent py-3 px-[17px] rounded-[7px] text-[13px] font-[550] cursor-pointer disabled:opacity-50 [&_svg]:w-4 [&_svg]:h-4"
            >
              {saving ? "Saving…" : "See my results"}
              <DiagnosticIcon name="arrow" />
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
