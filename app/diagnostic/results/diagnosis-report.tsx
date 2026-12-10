"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../../../lib/api";
import { STATUS_LABELS, type DiagnosisReport, type ReportArea } from "../../../lib/diagnosis";
import { DIAGNOSTIC_MINUTES, formatTime } from "../attempt";
import { DiagnosticHeader, DiagnosticIcon } from "../ui";
import { PRACTICE_KEY } from "../practice/practice-round";

const chipTone: Record<ReportArea["status"], string> = {
  focus_area: "text-danger border-[color-mix(in_srgb,_var(--danger)_45%,_transparent)]",
  watch: "text-foreground border-line",
  solid: "text-foreground border-foreground",
  not_enough_data: "text-muted border-line",
};

const based = (n: number) => `based on ${n} question${n === 1 ? "" : "s"}`;

function AreaRow({ area }: { area: ReportArea }) {
  const width = area.answered ? (area.correct / area.answered) * 100 : 0;
  return (
    <li className="border-t border-t-line py-4 first:border-t-0">
      <div className="flex justify-between items-start gap-3 flex-wrap">
        <div>
          <strong className="text-[14px] font-medium">{area.name}</strong>
          <p className="text-muted text-[11px] mt-1">
            {area.answered === 0
              ? `Not answered · ${area.questions} question${area.questions === 1 ? "" : "s"} in the diagnostic`
              : `${area.correct} of ${area.answered} right · ${based(area.answered)}`}
            {area.percent !== null ? ` · ${area.percent}%` : ""}
          </p>
        </div>
        <span className="flex gap-1.5 flex-wrap">
          {area.evidence === "early_signal" && (
            <span className="text-[10px] py-1 px-2 border border-line rounded-[5px] text-muted">Early signal</span>
          )}
          <span className={`text-[10px] py-1 px-2 border rounded-[5px] bg-background ${chipTone[area.status]}`}>
            {STATUS_LABELS[area.status]}
          </span>
        </span>
      </div>
      {area.answered > 0 && (
        <div className="h-[6px] bg-line rounded-[6px] mt-3 overflow-hidden" aria-hidden="true">
          <span className="block h-full bg-accent rounded-[inherit]" style={{ width: `${width}%` }} />
        </div>
      )}
    </li>
  );
}

/** Screen 5: the diagnosis report. Everything shown comes from the server's rules (no LLM, no score prediction). */
export default function DiagnosisReportView({ sessionId, name }: { sessionId: string; name: string }) {
  const router = useRouter();
  const [report, setReport] = useState<DiagnosisReport | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    api<DiagnosisReport>(`/diagnoses/${sessionId}`)
      .then(setReport)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load your report."));
  }, [sessionId]);

  async function startPractice() {
    if (busy.current || !report) return;
    busy.current = true;
    setStarting(true);
    try {
      // The server builds the practice plan from the saved result; the browser only names the diagnostic.
      const practice = await api<{ id: string }>("/sessions", {
        body: { mode: "practice", from_diagnostic: report.session_id },
      });
      try { localStorage.setItem(PRACTICE_KEY, practice.id); } catch { /* the round still opens below */ }
      router.push("/diagnostic/practice");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start practice. Please try again.");
      busy.current = false;
      setStarting(false);
    }
  }

  return (
    <div className="min-h-svh text-foreground bg-background [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-focus [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-4">
      <DiagnosticHeader label="YOUR DIAGNOSTIC REPORT" />
      <main className="max-w-240 m-auto pt-14 px-[35px] pb-17.5 max-[650px]:py-9 max-[650px]:px-5">
        {!report ? (
          <p className="text-center text-muted text-[14px] py-20" role={error ? "alert" : "status"}>
            {error || "Loading your report…"}
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <span className="text-[9px] tracking-[1.8px] font-semibold text-accent">YOUR STARTING POINT</span>
              <span className="text-[11px] py-1 px-2.5 rounded-[6px] border border-line bg-surface">
                Initial assessment · {report.form_label}
              </span>
            </div>
            <h1 className="mt-4 mb-3 text-[clamp(28px,_4vw,_42px)] font-medium leading-[1.2] tracking-[-1.4px]">
              {name ? `${name}, here’s your diagnostic report.` : "Your diagnostic report"}
            </h1>
            <p className="text-muted text-[13px] leading-[1.8]">{report.disclaimer}</p>

            <div className="grid grid-cols-3 gap-4 mt-8 max-[650px]:grid-cols-1 [&_>_div]:bg-surface [&_>_div]:border [&_>_div]:border-line [&_>_div]:rounded-[12px] [&_>_div]:p-5 [&_span]:block [&_span]:text-[11px] [&_span]:text-muted [&_strong]:block [&_strong]:my-2.5 [&_strong]:text-[34px] [&_strong]:font-[550] [&_strong]:tabular-nums [&_strong]:tracking-[-1.5px]">
              <div>
                <span>Questions correct</span>
                <strong>{report.correct}/{report.total_questions}</strong>
                <span>{report.answered} answered · {report.unanswered} not answered</span>
              </div>
              <div>
                <span>Areas assessed</span>
                <strong>{report.areas_assessed}</strong>
                <span>Areas with at least 2 answers</span>
              </div>
              <div>
                <span>Time taken</span>
                <strong>{formatTime(report.elapsed_ms)}</strong>
                <span>{report.timed_out ? "Time ran out" : `Of ${DIAGNOSTIC_MINUTES} minutes`}</span>
              </div>
            </div>

            <section
              className="bg-surface border border-line rounded-[12px] p-7 mt-6 max-[650px]:p-5"
              aria-labelledby="breakdown-title"
            >
              <span className="block text-accent text-[10px] font-semibold tracking-[1.3px] mb-2">OBSERVED · YOUR ANSWERS</span>
              <h2 id="breakdown-title" className="text-[19px] font-[550] tracking-[-.5px] mb-2">Skill breakdown</h2>
              <p className="text-muted text-[12px] leading-[1.8] mb-4">
                One answer is not enough to judge a skill, so those show “Not enough data”. Two to four answers are an
                early signal. Verbal is shown as Critical Reasoning and Reading; skill-level detail comes with practice.
              </p>
              {report.sections.map((section) => (
                <div key={section.section} className="mt-5">
                  <div className="flex justify-between gap-3 text-[13px]">
                    <strong className="font-[550]">{section.name}</strong>
                    <span className="text-muted">{section.correct} of {section.answered} right · {based(section.answered)}</span>
                  </div>
                  <ul className="list-none p-0 m-0 mt-2">
                    {section.areas.map((area) => <AreaRow key={area.id} area={area} />)}
                  </ul>
                </div>
              ))}
              {report.observed_strengths.length > 0 && (
                <p className="text-[12px] text-muted mt-5">
                  <strong className="text-foreground font-medium">All right so far: </strong>
                  {report.observed_strengths.join(", ")}. A small sample; practice will confirm it.
                </p>
              )}
            </section>

            <section
              className="border border-line rounded-[12px] p-7 mt-6 bg-surface [&&]:border-t-3 [&&]:border-t-accent max-[650px]:p-5"
              aria-labelledby="next-title"
            >
              <span className="block text-accent text-[10px] font-semibold tracking-[1.3px] mb-2">INTERPRETATION · RULES-BASED</span>
              <h2 id="next-title" className="text-[19px] font-[550] tracking-[-.5px] mb-2">
                {report.focus ? `Your focus: ${report.focus.name}` : report.recommendation.title}
              </h2>
              {report.focus && <p className="text-[13px] leading-[1.8] mb-2">{report.focus.reason}</p>}
              <p className="text-muted text-[13px] leading-[1.8] mb-5">{report.recommendation.text}</p>
              {error && <p className="text-danger text-[13px] mb-3" role="alert">{error}</p>}
              <button
                type="button"
                onClick={startPractice}
                disabled={starting}
                className="w-full inline-flex items-center justify-center gap-3 bg-accent text-button-text border border-transparent py-3.5 px-4 rounded-[8px] text-[14px] font-[550] cursor-pointer disabled:opacity-50 [&_svg]:w-4 [&_svg]:h-4"
              >
                {starting ? "Starting…" : `${report.recommendation.button} · 20 questions`}
                <DiagnosticIcon name="arrow" />
              </button>
              <p className="text-[11px] text-muted mt-3">
                Or <Link className="underline" href="/diagnostic/practice">choose your own practice</Link>.
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
