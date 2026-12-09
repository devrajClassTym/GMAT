"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { REASON_ACTIONS, SKILL_STATUS, TREND_LABELS, formatDate, type SkillRow } from "../../../lib/dashboard";
import { BAR, BUTTON, CARD, CHIP, EYEBROW, H2 } from "./page-shell";

const GROUPS = [
  { section: "quantitative_reasoning", label: "QUANTITATIVE" },
  { section: "verbal_reasoning", label: "VERBAL" },
  { section: "data_insights", label: "DATA INSIGHTS" },
];

function whatToDo(skill: SkillRow): string {
  if (skill.based_on <= 1) return "Answer a few questions in this skill so we can judge it.";
  if (skill.top_reason) return REASON_ACTIONS[skill.top_reason];
  if (skill.status === "solid") return "Keep it warm with a mixed set now and then.";
  return "Practise a set weighted to this skill and pick a reason when you miss one.";
}

export function SkillMap({ data }: { data: SkillRow[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section className={CARD} aria-labelledby="skills-title">
      <p className={EYEBROW}>SKILL MAP</p>
      <h2 className={H2} id="skills-title">What is holding you back</h2>
      <p className="text-[#6c768a] mt-[5px] mb-4 text-sm">Based on your last 10 answers in each skill. Practice starts 20 questions weighted toward that skill. Tap a skill to see what you missed.</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm [&_thead_th]:text-[#6c768a] [&_thead_th]:text-[10px] [&_thead_th]:tracking-[1px] [&_thead_th]:font-bold [&_thead_th]:uppercase [&_thead_th]:pt-3 [&_thead_th]:pr-3 [&_thead_th]:pb-2 [&_thead_th]:pl-0 [&_td]:py-[9px] [&_td]:pr-3 [&_td]:pl-0 [&_td]:border-t [&_td]:border-[#eff2f7] [&_th[scope=row]]:py-[9px] [&_th[scope=row]]:pr-3 [&_th[scope=row]]:pl-0 [&_th[scope=row]]:border-t [&_th[scope=row]]:border-[#eff2f7] [&_tbody_th]:font-bold [&_tbody_th]:leading-[1.25] [&_td:last-child]:pr-0 [&_th:last-child]:pr-0 min-w-160 table-fixed [&_thead_th:nth-child(1)]:w-[31%] [&_thead_th:nth-child(2)]:w-1/5 [&_thead_th:nth-child(3)]:w-[26%] [&_thead_th:nth-child(4)]:w-[10%] [&_thead_th:nth-child(5)]:w-[13%]">
          <thead><tr><th scope="col">Skill</th><th scope="col">Status</th><th scope="col">Correct</th><th scope="col">Trend</th><th scope="col"><span className="sr-only">Practice skill</span></th></tr></thead>
          {GROUPS.map((group) => {
            const skills = data.filter((s) => s.section === group.section);
            if (!skills.length) return null;
            return (
              <tbody key={group.section}>
                <tr className="[&_th]:border-t-0 [&_th]:pt-[21px] [&_th]:px-0 [&_th]:pb-1.5 [&_th]:text-[#6c768a] [&_th]:text-[11px] [&_th]:tracking-[1px]"><th colSpan={5} scope="rowgroup">{group.label}</th></tr>
                {skills.map((skill) => {
                  const status = SKILL_STATUS[skill.status];
                  const expanded = open === skill.skill_id;
                  return (
                    <Fragment key={skill.skill_id}>
                      <tr>
                        <th scope="row">
                          <button type="button" className="text-left font-bold cursor-pointer hover:underline" aria-expanded={expanded} aria-controls={`skill-${skill.skill_id}`} onClick={() => setOpen(expanded ? null : skill.skill_id)}>
                            {skill.name} <span className="text-[#6c768a] font-normal" aria-hidden="true">{expanded ? "▴" : "▾"}</span>
                          </button>
                        </th>
                        <td><span className={CHIP} data-tone={status.tone}>{status.label}</span></td>
                        <td>
                          <div className={BAR}><span data-tone={status.tone} style={{ width: `${skill.based_on ? (skill.correct / skill.based_on) * 100 : 0}%` }} /></div>
                          <span className="text-[#6c768a] text-[13px] m-0">{skill.based_on ? `${skill.correct} of ${skill.based_on}${skill.percent !== null ? ` · ${skill.percent}%` : ""}` : "No answers yet"}</span>
                        </td>
                        <td>{skill.trend ? TREND_LABELS[skill.trend] : "–"}</td>
                        <td><Link className={BUTTON} href={skill.practice_href} aria-label={`Practice ${skill.name}`}>Practice</Link></td>
                      </tr>
                      {expanded && (
                        <tr id={`skill-${skill.skill_id}`}>
                          <td colSpan={5} className="bg-[#f8f9fc] !px-4 !py-3.5">
                            <p className="m-0"><strong>What to do: </strong>{whatToDo(skill)}</p>
                            {skill.missed.length > 0 ? (
                              <>
                                <p className="mt-2.5 mb-1 text-xs font-bold text-[#6c768a]">Missed in your last {skill.based_on} answers</p>
                                <ul className="m-0 pl-4.5 grid gap-1 text-[13px]">
                                  {skill.missed.map((m) => (
                                    <li key={`${m.question_id}-${m.at}`}>{m.topic ?? "Question"} <span className="text-[#8a94a7]">· {formatDate(m.at)}</span></li>
                                  ))}
                                </ul>
                                <Link className="inline-block mt-2.5 text-[#ac1c43] font-bold underline text-[13px]" href="/mistake-log">Open the Mistake Log →</Link>
                              </>
                            ) : (
                              <p className="mt-2 mb-0 text-[13px] text-[#6c768a]">{skill.based_on ? "No misses in your last answers here." : "Nothing answered in this skill yet."}</p>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
      <p className="text-xs text-[#6c768a] mt-3.5 mb-0">A skill with only 2 to 4 answers never shows Solid until you have 5 or more. Data Insights skill names are drafts.</p>
    </section>
  );
}
