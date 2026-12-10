import { SECTION_STATUS, type SectionCard } from "../../../lib/dashboard";
import { CHIP, EYEBROW, H2 } from "./page-shell";

/** Sparkline points: each session's share correct, oldest first, on a 140 x 28 box. */
function points(sessions: SectionCard["sessions"]) {
  const step = sessions.length > 1 ? 132 / (sessions.length - 1) : 0;
  return sessions.map((s, i) => `${4 + i * step},${26 - (s.correct / s.answered) * 24}`).join(" ");
}

export function SectionOverview({ data }: { data: SectionCard[] }) {
  return (
    <section aria-labelledby="sections-title">
      <p className={EYEBROW}>WHERE YOU STAND</p>
      <h2 id="sections-title" className={H2}>Your three sections</h2>
      <p className="text-[#6c768a] mt-[5px] mb-4 text-sm">Accuracy over your last 20 answers in each section. Not a GMAT score prediction.</p>
      <div className="grid grid-cols-3 gap-4 max-[640px]:grid-cols-1 max-[640px]:gap-3">
        {data.map((section) => {
          const status = SECTION_STATUS[section.status];
          return (
            <article className="bg-white border border-[#e5eaf3] rounded-[20px] p-[23px] max-[640px]:p-5 min-h-43 max-[640px]:min-h-40" key={section.section}>
              <div className="flex items-center justify-between gap-2.5 max-[900px]:items-start max-[900px]:flex-col max-[900px]:gap-[7px] max-[640px]:flex-row">
                <h3 className="text-base font-bold m-0">{section.name}</h3>
                <span className={CHIP} data-tone={status.tone}>{status.label}</span>
              </div>
              {section.based_on === 0 ? (
                <p className="text-[#6c768a] text-[13px] mt-4 mb-0">No answers in this section yet.</p>
              ) : (
                <>
                  <p className="text-[38px] leading-[1.1] font-[750] tracking-[-1px] mt-2.5 mb-0">{section.correct}/{section.based_on}</p>
                  <p className="text-[#6c768a] text-[13px] m-0">
                    {section.percent !== null ? `${section.percent}% · last ${section.based_on} answers` : "Percent shows after 10 answers"}
                  </p>
                </>
              )}
              {section.sessions.length > 1 && (
                <svg className="block w-35 h-7 mt-1.5" viewBox="0 0 140 28" role="img" aria-label={`${section.name}, last ${section.sessions.length} sessions: ${section.sessions.map((s) => `${s.correct} of ${s.answered}`).join(", ")}`}>
                  <polyline points={points(section.sessions)} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              {section.answers_to_percent > 0 && section.based_on > 0 && (
                <p className="text-[#6c768a] text-[13px] mt-[17px] mb-0">Answer {section.answers_to_percent} more to see your level.</p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
