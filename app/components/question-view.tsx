"use client";

/**
 * One question screen for Diagnostic, Practice and (later) Exam.
 * Shows every stimulus kind (text, table, statements, chart) and every
 * response format (single choice, row choice, two-part, dropdowns).
 * It only displays and reports choices; checking answers happens on the server.
 */
import { forwardRef, useState, type ReactNode } from "react";
import {
  choose,
  picked,
  sectionName,
  typeName,
  type AnswerValue,
  type Stimulus,
  type StudentQuestion,
} from "../../lib/question";

const optionClass = (selected: boolean, locked: boolean) =>
  `flex items-center gap-[15px] border border-line py-3 px-4 rounded-[7px] text-[14px] cursor-pointer hover:border-accent [&_input]:absolute [&_input]:w-px [&_input]:h-px [&_input]:opacity-0 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus has-[:focus-visible]:outline-offset-[3px] ${selected ? "[&&]:border-accent [&&]:bg-[color-mix(in_srgb,_var(--accent)_7%,_var(--surface))] [&&]:[&_>_span:first-of-type]:border-accent [&&]:[&_>_span:first-of-type]:text-accent [&&]:[&_>_span:last-child]:border-4 [&&]:[&_>_span:last-child]:border-accent" : ""} ${locked ? "[&&]:cursor-default" : ""}`;

/** Text to show above a stimulus: drops a plain-text copy of a table that is also drawn as a table. */
function introText(stimulus: Stimulus): string {
  const text = stimulus.content ?? "";
  if (stimulus.kind === "table" && stimulus.table) {
    return text.split("\n").filter(line => !line.trim().startsWith("|")).join("\n").trim();
  }
  return text;
}

/** "(1) text" in the bank already carries its number; avoid showing "(1) (1)". */
const statementText = (statement: string | { text: string }) =>
  (typeof statement === "string" ? statement : statement.text).replace(/^\(\d+\)\s*/, "");

/** Data Sufficiency instructions repeat all five answer choices, which are listed right below. */
const instructionText = (question: StudentQuestion) =>
  question.response.format === "single_choice"
    ? question.instructions.replace(/\s*Select one answer choice:[\s\S]*$/, " Select one answer choice.").trim()
    : question.instructions;

function StimulusBlock({ stimulus }: { stimulus: Stimulus }) {
  const box = "bg-background border border-line rounded-[8px] py-4.5 px-5 mt-5.5 text-[13px] leading-[1.9]";
  return (
    <figure className={box} aria-label={stimulus.title ?? stimulus.kind}>
      {stimulus.title && <figcaption className="text-[11px] font-semibold text-muted mb-2">{stimulus.title}</figcaption>}
      {/* A statements stimulus repeats its statements in content, so show the list only. */}
      {introText(stimulus) && !(stimulus.kind === "statements" && stimulus.statements?.length) && (
        <p className="whitespace-pre-line m-0">{introText(stimulus)}</p>
      )}
      {stimulus.kind === "table" && stimulus.table && (
        <div className="overflow-x-auto mt-2">
          <table className="w-full border-collapse text-[12px] [&_th]:text-left [&_th]:font-semibold [&_th]:border-b [&_th]:border-line [&_th]:py-1.5 [&_th]:px-2 [&_td]:border-b [&_td]:border-line [&_td]:py-1.5 [&_td]:px-2">
            <thead>
              <tr>{stimulus.table.columns.map((column, i) => <th key={i} scope="col">{column}</th>)}</tr>
            </thead>
            <tbody>
              {stimulus.table.rows.map((row, r) => (
                <tr key={r}>{row.map((cell, c) => <td key={c}>{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {stimulus.kind === "statements" && stimulus.statements && (
        <ol className="list-none m-0 mt-2 p-0 grid gap-1.5">
          {stimulus.statements.map((statement, i) => (
            <li key={i}>
              <strong className="font-semibold">({i + 1})</strong>{" "}
              {statementText(statement)}
            </li>
          ))}
        </ol>
      )}
      {stimulus.kind === "chart" && stimulus.chart && <ChartImage chart={stimulus.chart} />}
    </figure>
  );
}

/**
 * A chart from the bank. The image carries the full description as its alt
 * text for screen readers; the description is shown as text only when the
 * image is not held or fails to load, so the question can still be answered.
 */
function ChartImage({ chart }: { chart: NonNullable<Stimulus["chart"]> }) {
  const [failed, setFailed] = useState(false);
  const src = chart.image_id ? `${process.env.NEXT_PUBLIC_API_URL}/bank/assets/${chart.image_id}` : null;
  if (src && !failed) {
    return (
      <div className="mt-2 rounded-[7px] border border-line bg-white p-2 overflow-x-auto">
        {/* eslint-disable-next-line @next/next/no-img-element -- a locked-down SVG from our API; next/image adds nothing here */}
        <img
          src={src}
          alt={chart.alt_text}
          className="block w-full min-w-[480px] h-auto"
          onError={() => setFailed(true)}
        />
        <p className="m-0 mt-1 text-[11px] text-muted sm:hidden">Scroll sideways to see the whole chart.</p>
      </div>
    );
  }
  return (
    <div className="mt-2">
      <p className="m-0 mb-2 text-[11px] text-muted" role="note">
        {failed ? "The chart could not be loaded. Its description is shown instead." : "Chart image not available yet. Its description is shown instead."}
      </p>
      <p className="m-0 italic">{chart.alt_text}</p>
    </div>
  );
}

/** Stem text where [blank_id] markers become dropdowns. */
function StemWithBlanks({ question, render }: { question: StudentQuestion; render: (id: string) => ReactNode }) {
  if (question.response.format !== "dropdowns") return <>{question.stem}</>;
  const ids = question.response.blanks.map(b => b.id);
  const pattern = new RegExp(`\\[{1,2}(${ids.map(id => id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\]{1,2}`, "g");
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of question.stem.matchAll(pattern)) {
    parts.push(question.stem.slice(last, match.index));
    parts.push(<span key={match.index}>{render(match[1])}</span>);
    last = (match.index ?? 0) + match[0].length;
  }
  parts.push(question.stem.slice(last));
  return <>{parts}</>;
}

export const QuestionView = forwardRef<HTMLHeadingElement, {
  question: StudentQuestion;
  value: AnswerValue | null;
  onChange: (value: AnswerValue) => void;
  locked: boolean;
  position: number;
  total: number | null;
  headingId?: string;
}>(function QuestionView({ question, value, onChange, locked, position, total, headingId = "question-title" }, heading) {
  const r = question.response;
  const set = (target: string | null, optionId: string) => {
    if (!locked) onChange(choose(question, value, target, optionId));
  };
  const select = (id: string) => {
    const blank = r.format === "dropdowns" ? r.blanks.find(b => b.id === id) : undefined;
    if (!blank) return null;
    const index = r.format === "dropdowns" ? r.blanks.indexOf(blank) : 0;
    return (
      <select
        aria-label={`Blank ${index + 1}`}
        className="mx-1 my-0.5 py-1 px-2 border border-line rounded-[6px] bg-background text-foreground text-[inherit] focus-visible:outline-3 focus-visible:outline-focus"
        value={picked(value, id) ?? ""}
        disabled={locked}
        onChange={event => set(id, event.target.value)}
      >
        <option value="" disabled>Select…</option>
        {blank.options.map(option => <option key={option.id} value={option.id}>{option.text}</option>)}
      </select>
    );
  };
  const blanksInStem = r.format === "dropdowns" && r.blanks.every(b => question.stem.includes(`[${b.id}]`));

  return (
    <div>
      <div className="flex items-center justify-between gap-[15px] [&_>_span:first-child]:text-[9px] [&_>_span:first-child]:tracking-[1px] [&_>_span:first-child]:text-accent [&_>_span:first-child]:font-[550] [&_>_span:last-child]:text-muted [&_>_span:last-child]:text-[10px] [&_>_span:last-child]:whitespace-nowrap max-[600px]:flex-wrap">
        <span>{sectionName(question.section).toUpperCase()}</span>
        <span>Question {position}{total ? ` of ${total}` : ""}</span>
      </div>
      <div className="flex items-center gap-2 text-[10px] text-muted mt-2.5">{typeName(question.question_type)}</div>
      {question.stimuli.map(stimulus => <StimulusBlock key={stimulus.id} stimulus={stimulus} />)}
      <h2
        id={headingId}
        ref={heading}
        tabIndex={-1}
        className={`mt-[27px] mb-2 mx-0 font-medium leading-[1.65] tracking-[-.4px] outline-none ${question.stem.length > 240 ? "text-[16px]" : "text-[clamp(18px,_2vw,_23px)]"}`}
      >
        {blanksInStem ? <StemWithBlanks question={question} render={select} /> : question.stem}
      </h2>
      <p className="text-[11px] text-muted mt-0 mb-5">{instructionText(question)}</p>

      <fieldset className="grid gap-[11px] border-0 m-0 p-0 min-w-0" disabled={locked}>
        <legend className="sr-only">Your answer</legend>
        {r.format === "single_choice" && r.options.map(option => {
          const selected = picked(value, null) === option.id;
          return (
            <label key={option.id} className={optionClass(selected, locked)}>
              <input type="radio" name={question.question_id} value={option.id} checked={selected} onChange={() => set(null, option.id)} />
              <span className="w-6.5 h-6.5 shrink-0 border border-line rounded-[5px] text-[10px] text-muted grid place-items-center">{option.id}</span>
              <span className="leading-[1.7]">{option.text}</span>
              <span className="w-[13px] h-[13px] shrink-0 border border-line rounded-full ml-auto" aria-hidden="true" />
            </label>
          );
        })}

        {r.format === "row_choice" && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px] [&_th]:font-semibold [&_th]:py-2 [&_th]:px-3 [&_td]:py-2.5 [&_td]:px-3 [&_tr]:border-b [&_tr]:border-line">
              <thead>
                <tr>
                  {r.columns.map(column => <th key={column.id} scope="col" className="w-24 text-center">{column.text}</th>)}
                  <th scope="col" className="text-left">Statement</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map(row => (
                  <tr key={row.id}>
                    {r.columns.map(column => (
                      <td key={column.id} className="text-center">
                        <input
                          type="radio"
                          className="w-4 h-4 accent-[var(--accent)]"
                          name={`${question.question_id}-${row.id}`}
                          aria-label={`${column.text}: ${row.text}`}
                          checked={picked(value, row.id) === column.id}
                          onChange={() => set(row.id, column.id)}
                        />
                      </td>
                    ))}
                    <td className="leading-[1.7]">{row.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {r.format === "two_part" && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px] [&_th]:font-semibold [&_th]:py-2 [&_th]:px-3 [&_td]:py-2.5 [&_td]:px-3 [&_tr]:border-b [&_tr]:border-line">
              <thead>
                <tr>
                  {r.columns.map(column => <th key={column.id} scope="col" className="w-28 text-center">{column.text}</th>)}
                  <th scope="col" className="text-left">Option</th>
                </tr>
              </thead>
              <tbody>
                {r.options.map(option => (
                  <tr key={option.id}>
                    {r.columns.map(column => (
                      <td key={column.id} className="text-center">
                        <input
                          type="radio"
                          className="w-4 h-4 accent-[var(--accent)]"
                          name={`${question.question_id}-${column.id}`}
                          aria-label={`${column.text}: ${option.text}`}
                          checked={picked(value, column.id) === option.id}
                          onChange={() => set(column.id, option.id)}
                        />
                      </td>
                    ))}
                    <td className="leading-[1.7]">{option.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {r.format === "dropdowns" && !blanksInStem && (
          <div className="grid gap-3 text-[14px]">
            {r.blanks.map((blank, i) => (
              <label key={blank.id} className="flex items-center gap-2 flex-wrap">
                <span className="text-muted text-[12px]">Blank {i + 1}</span>
                {select(blank.id)}
              </label>
            ))}
          </div>
        )}
      </fieldset>
    </div>
  );
});
