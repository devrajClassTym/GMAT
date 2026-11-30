import type { DashboardData } from "./types";

export function WhyYouMiss({ data }: { data: DashboardData["whyYouMiss"] }) {
  const maximum = Math.max(...data.reasons.map((reason) => reason.count), 1);
  return (
    <section className="bg-white border border-[#e5eaf3] rounded-[20px] p-[23px] max-[640px]:p-5" aria-labelledby="misses-title" id="mistake-patterns">
      <p className="text-[11px] font-[750] tracking-[1.5px] text-[#b51b43] mt-0 mb-1">{data.eyebrow}</p>
      <h2 className="text-[22px] font-bold leading-[1.25] tracking-[-.35px] m-0 max-[640px]:text-[21px]" id="misses-title">{data.title}</h2>
      <div className="grid grid-cols-[1.45fr_1fr] gap-10 mt-4 items-start max-[900px]:gap-6 max-[900px]:grid-cols-1">
        <ul className="list-none m-0 p-0 grid gap-[9px] [&_li]:grid [&_li]:grid-cols-[160px_1fr_12px] [&_li]:items-center [&_li]:gap-3 [&_li]:text-sm [&_li]:leading-[1.2] max-[900px]:[&_li]:grid-cols-[170px_1fr_18px] max-[640px]:[&_li]:grid-cols-[122px_1fr_12px] max-[640px]:[&_li]:gap-2 max-[640px]:[&_li]:text-xs">
          {data.reasons.map((reason) => (
            <li key={reason.label}>
              <span>{reason.label}</span>
              <div className="h-2 bg-[#e8ecf5] rounded-md overflow-hidden [&_span]:block [&_span]:h-full [&_span]:rounded-[inherit] [&_[data-tone=focus]]:bg-[#d51d4c] [&_[data-tone=watch]]:bg-[#b37400] [&_[data-tone=solid]]:bg-[#1c8c58] [&_[data-tone=muted]]:bg-[#8b96aa] [&_[data-tone=blue]]:bg-[#3d5eaf]" aria-hidden="true"><span data-tone={reason.tone} style={{ width: `${reason.count / maximum * 100}%` }} /></div>
              <strong>{reason.count}</strong>
            </li>
          ))}
        </ul>
        <aside className="bg-[#fce7ee] p-4.5 rounded-2xl [&_h3]:text-[#b51b43] [&_h3]:text-base [&_h3]:font-bold [&_h3]:mt-0 [&_h3]:mb-1.5 [&_p]:mt-0 [&_p]:mb-3 [&_p]:leading-normal">
          <h3>{data.insightTitle}</h3>
          <p>{data.insight}</p>
          <span className="text-[#ac1c43] font-bold underline cursor-not-allowed" title="Mistake Log is not available in this preview" aria-disabled="true">{data.action}</span>
        </aside>
      </div>
    </section>
  );
}
