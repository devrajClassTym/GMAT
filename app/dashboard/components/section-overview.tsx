import type { DashboardData } from "./types";

export function SectionOverview({ data }: { data: DashboardData["sections"] }) {
  return (
    <section aria-labelledby="sections-title">
      <p className="text-[11px] font-[750] tracking-[1.5px] text-[#b51b43] mt-0 mb-1">{data.eyebrow}</p>
      <h2 id="sections-title" className="text-[22px] font-bold leading-[1.25] tracking-[-.35px] m-0 max-[640px]:text-[21px]">{data.title}</h2>
      <p className="text-[#6c768a] mt-[5px] mb-4 text-sm">{data.description}</p>
      <div className="grid grid-cols-3 gap-4 max-[640px]:grid-cols-1 max-[640px]:gap-3">
        {data.items.map((section) => (
          <article className="bg-white border border-[#e5eaf3] rounded-[20px] p-[23px] max-[640px]:p-5 min-h-43 max-[640px]:min-h-40" key={section.name}>
            <div className="flex items-center justify-between gap-2.5 max-[900px]:items-start max-[900px]:flex-col max-[900px]:gap-[7px] max-[640px]:flex-row">
              <h3 className="text-base font-bold m-0">{section.name}</h3>
              <span className="inline-block whitespace-nowrap py-[3px] px-2.5 rounded-[20px] text-[11px] font-bold data-[tone=focus]:bg-[#fce7ed] data-[tone=focus]:text-[#b51b43] data-[tone=watch]:bg-[#fff1cc] data-[tone=watch]:text-[#825000] data-[tone=solid]:bg-[#dcf2e7] data-[tone=solid]:text-[#176843] data-[tone=muted]:bg-[#ebeff5] data-[tone=muted]:text-[#4e596c]" data-tone={section.tone}>{section.status}</span>
            </div>
            <p className="text-[38px] leading-[1.1] font-[750] tracking-[-1px] mt-2.5 mb-0">{section.correct}/{section.total}</p>
            <p className="text-[#6c768a] text-[13px] m-0">{section.caption}</p>
            {section.trend.length > 0 && (
              <svg className="block w-35 h-7 mt-1.5" viewBox="0 0 140 28" role="img" aria-label={`${section.name} recent accuracy trend`}>
                <polyline points={section.trend.map((value, index) => `${4 + index * 32},${26 - value * 2.5}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {section.note && <p className="text-[#6c768a] text-[13px] mt-[17px] mb-0">{section.note}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
