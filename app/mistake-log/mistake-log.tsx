"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import { formatDate, formatSeconds, type AnswerPart, type MistakeLogData } from "../../lib/dashboard";
import { AppHeader } from "../dashboard/components/app-header";
import { SHELL, StatusMessage } from "../dashboard/components/page-shell";

const ALL_SKILLS = "All skills";
const ALL_REASONS = "All reasons";
const DATES = ["All time", "Last 7 days", "Last 30 days"] as const;
const DAY_MS = 86_400_000;

function Answer({ parts, tone }: { parts: AnswerPart[]; tone: "wrong" | "right" }) {
  const colour = tone === "wrong" ? "bg-[#fce7ed] text-[#b51b43]" : "bg-[#e6f5ee] text-[#19754c]";
  if (parts.length === 1 && parts[0]!.label === null) {
    return <span className={`rounded-md px-2 py-1 font-bold ${colour}`}>{parts[0]!.value}</span>;
  }
  return (
    <ul className="m-0 p-0 list-none grid gap-1">
      {parts.map((p, i) => (
        <li key={i} className="leading-snug">
          {p.label && <span className="text-[#6c768a]">{p.label}: </span>}
          <span className={`rounded px-1.5 font-bold ${colour}`}>{p.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** Mistake Log (Phase 5, D7, D12): every wrong answer from the server, no status column. */
export function MistakeLog() {
  const [data, setData] = useState<MistakeLogData | null>(null);
  const [error, setError] = useState("");
  const [skill, setSkill] = useState(ALL_SKILLS);
  const [reason, setReason] = useState(ALL_REASONS);
  const [date, setDate] = useState<string>(DATES[0]);
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await api<MistakeLogData>("/mistakes"));
      setNow(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your Mistake Log.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    void load();
  }, [load]);

  const mistakes = useMemo(() => data?.mistakes ?? [], [data]);
  const skills = useMemo(() => [ALL_SKILLS, ...new Set(mistakes.map((m) => m.skill_name))], [mistakes]);
  const reasons = useMemo(() => [ALL_REASONS, ...new Set(mistakes.map((m) => m.reason_label))], [mistakes]);
  const days = date === "Last 7 days" ? 7 : date === "Last 30 days" ? 30 : null;
  const filtered = mistakes.filter(
    (m) =>
      (skill === ALL_SKILLS || m.skill_name === skill) &&
      (reason === ALL_REASONS || m.reason_label === reason) &&
      (days === null || now - new Date(m.at).getTime() <= days * DAY_MS),
  );
  const reasonCounts = useMemo(
    () =>
      [...new Set(mistakes.map((m) => m.reason_label))]
        .map((label) => ({ label, count: mistakes.filter((m) => m.reason_label === label).length }))
        .sort((a, b) => b.count - a.count),
    [mistakes],
  );

  return (
    <div className={SHELL}>
      <AppHeader current="/mistake-log" mistakeCount={data?.total ?? null} />
      <main className="max-w-295 pt-8 px-6 pb-18 mx-auto grid grid-cols-[minmax(0,1fr)] gap-6 max-[700px]:pt-5 max-[700px]:px-4">
        <div>
          <p className="text-[11px] font-bold tracking-[1.5px] text-[#b51b43] uppercase m-0">Review loop</p>
          <h1 className="text-[32px] tracking-[-1px] mt-1.5 mb-1 font-[750]">Mistake Log</h1>
          <p className="text-[#6c768a] m-0 max-w-180">Turn wrong answers into a shorter list of things to check next time.</p>
        </div>
        {error ? (
          <StatusMessage onRetry={() => void load()}>{error}</StatusMessage>
        ) : !data ? (
          <StatusMessage>Loading your Mistake Log…</StatusMessage>
        ) : data.total === 0 ? (
          <StatusMessage>
            No mistakes yet. Wrong answers from practice and your diagnostic appear here.{" "}
            <Link className="text-[#ac1c43] font-bold underline" href="/diagnostic/practice">Start practising</Link>
          </StatusMessage>
        ) : (
          <>
            <section className="grid grid-cols-2 gap-4 max-[540px]:grid-cols-1" aria-label="Mistake summary">
              <Summary
                label="Total mistakes"
                value={String(data.total)}
                note={`${data.with_reason} of ${data.total} (${Math.round((data.with_reason / data.total) * 100)}%) have a reason you gave`}
              />
              <ReasonSummary reasons={reasonCounts} />
            </section>
            <section className="bg-white border border-[#e5eaf3] rounded-2xl p-5" aria-labelledby="filters-title">
              <div className="flex justify-between items-center gap-3 mb-4">
                <h2 id="filters-title" className="text-base m-0 font-bold">Filter your log</h2>
                <span className="text-xs text-[#6c768a]" role="status">{filtered.length} shown</span>
              </div>
              <div className="grid grid-cols-3 gap-3 max-[760px]:grid-cols-2 max-[440px]:grid-cols-1">
                <FilterDropdown label="Skill" value={skill} options={skills} onChange={setSkill} />
                <FilterDropdown label="Reason" value={reason} options={reasons} onChange={setReason} />
                <FilterDropdown label="Date" value={date} options={[...DATES]} onChange={setDate} />
              </div>
            </section>
            <section className="bg-white border border-[#e5eaf3] rounded-2xl overflow-hidden" aria-labelledby="rows-title">
              <div className="p-5 pb-3">
                <h2 id="rows-title" className="text-base m-0 font-bold">Every miss, with context</h2>
                <p className="text-xs text-[#6c768a] mt-1 mb-0">The trap is the explanation saved for the option you picked, when there is one.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-245 text-left text-xs">
                  <thead className="bg-[#f8f9fc] text-[#6c768a] uppercase tracking-[.7px] text-[10px]">
                    <tr>
                      {["Date / topic", "Skill", "Your answer", "Correct", "The trap you picked", "Your reason"].map((heading) => (
                        <th key={heading} scope="col" className="px-5 py-3 font-bold">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0f5]">
                    {filtered.map((m) => (
                      <tr key={m.attempt_id} className="align-top hover:bg-[#fcfdff]">
                        <td className="px-5 py-4 max-w-55">
                          <strong className="block">{m.topic ?? "Question"}</strong>
                          <span className="text-[#8a94a7]">
                            {formatDate(m.at)} · {m.mode === "diagnostic" ? "Diagnostic" : "Practice"}
                            {m.is_repeat ? " · repeat" : ""}
                          </span>
                        </td>
                        <td className="px-5 py-4">{m.skill_name}</td>
                        <td className="px-5 py-4 max-w-60"><Answer parts={m.your_answer} tone="wrong" /></td>
                        <td className="px-5 py-4 max-w-60"><Answer parts={m.correct_answer} tone="right" /></td>
                        <td className="px-5 py-4 max-w-75 text-[#4e5b75] leading-[1.5]">{m.trap ?? <span className="text-[#8a94a7]">No saved explanation for this one</span>}</td>
                        <td className="px-5 py-4 max-w-55">
                          <span className="whitespace-nowrap">{m.reason_label}</span>
                          {m.mismatch && (
                            <p className="mt-2 mb-0 rounded-lg bg-[#fff8e9] border border-[#f3d999] px-2.5 py-2 text-[11px] leading-snug text-[#715000]">
                              You marked this careless, but it took longer than usual ({formatSeconds(m.active_ms)} vs your usual {formatSeconds(data.median_ms)}). It may be a concept gap worth checking.
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!filtered.length && <p className="p-8 text-center text-sm text-[#6c768a]">No mistakes match these filters.</p>}
            </section>
            <section className="bg-white border border-[#e5eaf3] rounded-2xl p-5" aria-labelledby="patterns-title">
              <p className="text-[10px] font-bold tracking-[1.2px] text-[#b51b43] uppercase m-0">Pattern grid</p>
              <h2 id="patterns-title" className="text-base m-0 mt-1 font-bold">Where reasons cluster</h2>
              <p className="text-xs text-[#6c768a] mt-1 mb-4">
                Highlighted cells meet both thresholds: at least 3 misses and at least half of that skill’s wrong answers.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-160 text-left text-xs">
                  <thead>
                    <tr>
                      <th scope="col" className="p-3 text-[#6c768a]">Skill</th>
                      {data.patterns.columns.map((c) => (
                        <th key={c.code} scope="col" className="p-3 text-[#6c768a] text-center">{c.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0f5]">
                    {data.patterns.rows.map((row) => (
                      <tr key={row.skill_id}>
                        <th scope="row" className="p-3">{row.name} <span className="font-normal text-[#8a94a7]">({row.wrong})</span></th>
                        {row.cells.map((cell) => (
                          <td key={cell.code} className={`p-3 text-center ${cell.highlight ? "bg-[#fff3d9] text-[#8b5b00] font-bold" : "text-[#6c768a]"}`}>
                            {cell.count || "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.patterns.callouts.map((c) => (
                <p key={`${c.skill_id}-${c.code}`} className="mt-4 mb-0 rounded-lg bg-[#fff8e9] border border-[#f3d999] px-3.5 py-3 text-xs text-[#715000]">{c.text}</p>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function Summary({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="bg-white border border-[#e5eaf3] rounded-2xl p-5">
      <p className="text-[#b51b43] text-[10px] font-bold tracking-[1.2px] m-0">{label}</p>
      <strong className="block text-[32px] leading-none mt-2">{value}</strong>
      <span className="text-xs text-[#6c768a] mt-2 block">{note}</span>
    </div>
  );
}

function ReasonSummary({ reasons }: { reasons: { label: string; count: number }[] }) {
  const maximum = Math.max(...reasons.map((reason) => reason.count), 1);
  return (
    <div className="bg-white border border-[#e5eaf3] rounded-2xl p-5">
      <p className="text-[#b51b43] text-[10px] font-bold tracking-[1.2px] m-0">Reason given</p>
      <div className="grid gap-2 mt-3">
        {reasons.map((reason) => (
          <div key={reason.label} className="grid grid-cols-[minmax(105px,1fr)_1.4fr_18px] items-center gap-2 text-[11px]">
            <span className="truncate" title={reason.label}>{reason.label}</span>
            <div className="h-2 overflow-hidden rounded-md bg-[#e8ecf5]" aria-hidden="true">
              <span className="block h-full rounded-[inherit] bg-[#d51d4c]" style={{ width: `${reason.count / maximum * 100}%` }} />
            </div>
            <strong>{reason.count}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function FilterDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative grid gap-1.5 text-xs font-semibold text-[#4e5b75]">
      <span>{label}</span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between rounded-lg border border-[#d9e0ec] bg-white px-3 py-2.5 text-left font-normal text-[#1e335f] outline-none hover:border-[#b51b43] focus-visible:border-[#b51b43]"
      >
        <span className="truncate">{value}</span>
        <span className={`ml-2 text-[#6c768a] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div role="listbox" aria-label={label} className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-[#d9e0ec] bg-white p-1 shadow-[0_10px_25px_#203c6b1a]">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={option === value}
              onClick={() => { onChange(option); setOpen(false); }}
              className={`block w-full rounded-md px-3 py-2 text-left font-normal ${option === value ? "bg-[#fce7ed] text-[#b51b43]" : "text-[#1e335f] hover:bg-[#f8f9fc]"}`}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
