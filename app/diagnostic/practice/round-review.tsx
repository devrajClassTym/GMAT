/**
 * "Your skills now" on the practice result screen. Every number comes from the
 * server and counts first attempts only (rule 10); each one says how many
 * answers it rests on (rule 9). No score prediction (D11).
 */
import { STATUS_LABELS } from "../../../lib/diagnosis";
import reasons from "./data/mistake-reasons.json";
import type { RoundSummary } from "./practice-engine";

export const reasonLabel = (code: string) => reasons.find(r => r.id === code)?.label ?? code;

const chipTone: Record<RoundSummary["skills"][number]["status"], string> = {
  focus_area: "text-danger border-[color-mix(in_srgb,_var(--danger)_45%,_transparent)]",
  watch: "text-foreground border-line",
  solid: "text-foreground border-foreground",
  not_enough_data: "text-muted border-line",
};

const based = (n: number) => `based on your last ${n} first attempt${n === 1 ? "" : "s"}`;

export function RoundReview({ summary }: { summary: RoundSummary }) {
  if (!summary.skills.length) return null;
  return (
    <section aria-labelledby="skills-now-title" className="mb-7">
      <h2 id="skills-now-title" className="text-[15px] font-semibold mb-1">Your skills now</h2>
      <p className="text-[11px] text-muted mb-3">
        Counts only the first time you answer a question.
        {summary.repeats > 0 && ` ${summary.repeats} question${summary.repeats === 1 ? " was" : "s were"} seen before and ${summary.repeats === 1 ? "is" : "are"} not counted.`}
      </p>
      <ul className="border border-line rounded-[12px] overflow-hidden list-none m-0 p-0">
        {summary.skills.map(skill => (
          <li key={skill.skill_id} className="flex items-center gap-4 py-3 px-4.5 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-t-line max-[700px]:flex-wrap">
            <span className="flex-1 min-w-0">
              <strong className="block text-[12px] font-[550]">{skill.name}</strong>
              <small className="block text-muted text-[10px] mt-[3px]">
                {skill.this_round.answered
                  ? `This round: ${skill.this_round.correct} of ${skill.this_round.answered} right`
                  : "Not answered this round"}
                {skill.based_on > 0 && ` · overall ${skill.correct} of ${skill.based_on}${skill.percent !== null ? ` (${skill.percent}%)` : ""}, ${based(skill.based_on)}`}
              </small>
              {skill.running_low && (
                <small className="block text-[10px] mt-[3px] text-danger">
                  {skill.unseen_left === 0
                    ? "You have seen every question in this skill; later rounds reuse ones you answered before."
                    : `Only ${skill.unseen_left} new question${skill.unseen_left === 1 ? "" : "s"} left in this skill.`}
                </small>
              )}
            </span>
            <span className={`text-[10px] py-1 px-2 border rounded-[5px] whitespace-nowrap ${chipTone[skill.status]}`}>
              {STATUS_LABELS[skill.status]}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
