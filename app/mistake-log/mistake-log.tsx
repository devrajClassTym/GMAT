"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import mistakeData from "./data/mistake-log.json";

type Status = "Needs review" | "Reviewed";
type Mistake = {
  id: string;
  date: string;
  topic: string;
  skill: string;
  answer: string;
  correct: string;
  trap: string;
  reason: string;
  reasonId: string;
  status: Status;
};
const mistakes = mistakeData as Mistake[];
function answerCount(skill: string, reasonId: string) {
  return mistakes.filter(
    (mistake) => mistake.skill === skill && mistake.reasonId === reasonId,
  ).length;
}

export function MistakeLog() {
  const [skill, setSkill] = useState("All skills");
  const [reason, setReason] = useState("All reasons");
  const [status, setStatus] = useState("All statuses");
  const [date, setDate] = useState("All time");
  const skills = useMemo(
    () => ["All skills", ...new Set(mistakes.map((mistake) => mistake.skill))],
    [],
  );
  const reasons = useMemo(
    () => [
      "All reasons",
      ...new Set(mistakes.map((mistake) => mistake.reason)),
    ],
    [],
  );
  const filtered = mistakes.filter(
    (mistake) =>
      (skill === "All skills" || mistake.skill === skill) &&
      (reason === "All reasons" || mistake.reason === reason) &&
      (status === "All statuses" || mistake.status === status) &&
      (date === "All time" ||
        (date === "Last 7 days" && mistake.date.includes("Dec"))),
  );
  const skillNames = [...new Set(mistakes.map((mistake) => mistake.skill))];
  const reasonOptions = [
    ...new Map(
      mistakes.map((mistake) => [mistake.reasonId, mistake.reason]),
    ).entries(),
  ];
  const reasonCounts = [...new Set(mistakes.map((mistake) => mistake.reason))].map((label) => ({
    label,
    count: mistakes.filter((mistake) => mistake.reason === label).length,
  }));

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-[#1e335f] font-[Arial,Helvetica,sans-serif] text-sm leading-[1.4] scheme-light">
      <header className="bg-white border-b border-[#e5eaf3]">
        <div className="max-w-295 min-h-17 px-6 py-3 mx-auto flex items-center gap-6 max-[700px]:px-4 max-[700px]:gap-3 max-[700px]:flex-wrap">
          <Link
            className="text-[23px] font-[750] tracking-[-.6px] whitespace-nowrap [&_span]:font-normal"
            href="/"
          >
            GMAT<span>prep</span>
          </Link>
          <nav
            className="flex items-center gap-1 font-semibold text-[#4e5b75] max-[700px]:order-3 max-[700px]:w-full max-[700px]:justify-between max-[700px]:text-xs"
            aria-label="Main navigation"
          >
            {[
              ["/dashboard", "Dashboard"],
              ["/diagnostic/practice", "Practice"],
              ["/exam", "Exam"],
              ["/mistake-log", "Mistake Log"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                aria-current={href === "/mistake-log" ? "page" : undefined}
                className="rounded-xl border border-transparent px-3 py-2.5 whitespace-nowrap hover:bg-[#fce7ed] aria-[current=page]:bg-[#fce7ed] aria-[current=page]:border-[#f5c3d0] aria-[current=page]:text-[#b51b43]"
              >
                {label}
                {label === "Mistake Log" && (
                  <span className="bg-[#d51d4c] text-white rounded-[20px] px-[7px] py-px ml-1 text-xs">
                    {mistakes.length}
                  </span>
                )}
              </Link>
            ))}
          </nav>
          <span className="ml-auto size-10.5 rounded-full grid place-items-center bg-[#1e335f] text-white font-bold shrink-0">
            AR
          </span>
        </div>
      </header>
      <main className="max-w-295 pt-8 px-6 pb-18 mx-auto grid gap-6 max-[700px]:pt-5 max-[700px]:px-4">
        <div>
          <p className="text-[11px] font-bold tracking-[1.5px] text-[#b51b43] uppercase m-0">
            Review loop
          </p>
          <h1 className="text-[32px] tracking-[-1px] mt-1.5 mb-1 font-[750]">
            Mistake Log
          </h1>
          <p className="text-[#6c768a] m-0 max-w-180">
            Turn wrong answers into a shorter list of things to check next time.
          </p>
        </div>
        <section
          className="grid grid-cols-2 gap-4 max-[540px]:grid-cols-1"
          aria-label="Mistake summary"
        >
          <Summary
            label="Total mistakes"
            value={String(mistakes.length)}
            note="Across your recorded practice"
          />
          <ReasonSummary reasons={reasonCounts} />
        </section>
        <section
          className="bg-white border border-[#e5eaf3] rounded-2xl p-5"
          aria-labelledby="filters-title"
        >
          <div className="flex justify-between items-center gap-3 mb-4">
            <h2 id="filters-title" className="text-base m-0 font-bold">
              Filter your log
            </h2>
            <span className="text-xs text-[#6c768a]">
              {filtered.length} shown
            </span>
          </div>
          <div className="grid grid-cols-4 gap-3 max-[760px]:grid-cols-2 max-[440px]:grid-cols-1">
            {[
              ["Skill", skill, setSkill, skills],
              ["Reason", reason, setReason, reasons],
              ["Status", status, setStatus, ["All statuses", "Needs review", "Reviewed"]],
              ["Date", date, setDate, ["All time", "Last 7 days"]],
            ].map(([label, value, setter, options]) => (
              <FilterDropdown
                key={label as string}
                label={label as string}
                value={value as string}
                options={options as string[]}
                onChange={setter as (value: string) => void}
              />
            ))}
          </div>
        </section>
        <section
          className="bg-white border border-[#e5eaf3] rounded-2xl overflow-hidden"
          aria-labelledby="rows-title"
        >
          <div className="p-5 pb-3">
            <h2 id="rows-title" className="text-base m-0 font-bold">
              Every miss, with context
            </h2>
            <p className="text-xs text-[#6c768a] mt-1 mb-0">
              The trap is the rationale saved for the option you picked.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-245 text-left text-xs">
              <thead className="bg-[#f8f9fc] text-[#6c768a] uppercase tracking-[.7px] text-[10px]">
                <tr>
                  {[
                    "Date / topic",
                    "Skill",
                    "Your answer",
                    "Correct",
                    "The trap you picked",
                    "Your reason",
                    "Status",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-5 py-3 font-bold"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0f5]">
                {filtered.map((mistake) => (
                  <tr key={mistake.id} className="align-top hover:bg-[#fcfdff]">
                    <td className="px-5 py-4">
                      <strong className="block">{mistake.topic}</strong>
                      <span className="text-[#8a94a7]">{mistake.date}</span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {mistake.skill}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-md bg-[#fce7ed] px-2 py-1 font-bold text-[#b51b43]">
                        {mistake.answer}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-md bg-[#e6f5ee] px-2 py-1 font-bold text-[#19754c]">
                        {mistake.correct}
                      </span>
                    </td>
                    <td className="px-5 py-4 max-w-75 text-[#4e5b75] leading-[1.5]">
                      {mistake.trap}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {mistake.reason}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {mistake.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!filtered.length && (
            <p className="p-8 text-center text-sm text-[#6c768a]">
              No mistakes match these filters.
            </p>
          )}
        </section>
        <section
          className="bg-white border border-[#e5eaf3] rounded-2xl p-5"
          aria-labelledby="patterns-title"
        >
          <p className="text-[10px] font-bold tracking-[1.2px] text-[#b51b43] uppercase m-0">
            Pattern grid
          </p>
          <h2 id="patterns-title" className="text-base m-0 mt-1 font-bold">
            Where reasons cluster
          </h2>
          <p className="text-xs text-[#6c768a] mt-1 mb-4">
            Highlighted cells meet both thresholds: at least 3 misses and at
            least half of that skill’s wrong answers.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 text-left text-xs">
              <thead>
                <tr>
                  <th className="p-3 text-[#6c768a]">Skill</th>
                  {reasonOptions.map(([id, label]) => (
                    <th key={id} className="p-3 text-[#6c768a]">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0f5]">
                {skillNames.map((skillName) => {
                  const totalForSkill = mistakes.filter(
                    (mistake) => mistake.skill === skillName,
                  ).length;
                  return (
                    <tr key={skillName}>
                      <th scope="row" className="p-3 whitespace-nowrap">
                        {skillName}
                      </th>
                      {reasonOptions.map(([reasonId]) => {
                        const count = answerCount(skillName, reasonId);
                        const highlighted =
                          count >= 3 && count * 2 >= totalForSkill;
                        return (
                          <td
                            key={reasonId}
                            className={`p-3 text-center ${highlighted ? "bg-[#fff3d9] text-[#8b5b00] font-bold" : "text-[#6c768a]"}`}
                          >
                            {count || "—"}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {skillNames.flatMap((skillName) =>
            reasonOptions
              .filter(([reasonId]) => {
                const count = answerCount(skillName, reasonId);
                return (
                  count >= 3 &&
                  count * 2 >=
                    mistakes.filter((mistake) => mistake.skill === skillName)
                      .length
                );
              })
              .map(([reasonId, label]) => (
                <p
                  key={`${skillName}-${reasonId}`}
                  className="mt-4 mb-0 rounded-lg bg-[#fff8e9] border border-[#f3d999] px-3.5 py-3 text-xs text-[#715000]"
                >
                  You marked ‘{label.toLowerCase()}’ on{" "}
                  {answerCount(skillName, reasonId)} of{" "}
                  {
                    mistakes.filter((mistake) => mistake.skill === skillName)
                      .length
                  }{" "}
                  wrong {skillName} answers.
                </p>
              )),
          )}
        </section>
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
