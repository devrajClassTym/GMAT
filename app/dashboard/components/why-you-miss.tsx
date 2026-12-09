import Link from "next/link";
import type { WhyYouMiss as Data } from "../../../lib/dashboard";
import { BAR, CARD, EYEBROW, H2 } from "./page-shell";

/** Counts of the student's own reasons; shown once 8 wrong answers have one (rules doc). */
export function WhyYouMiss({ data }: { data: Data }) {
  if (!data.show) {
    if (data.wrong === 0) return null;
    return (
      <section className={CARD} aria-labelledby="misses-title" id="mistake-patterns">
        <p className={EYEBROW}>WHY YOU MISS</p>
        <h2 className={H2} id="misses-title">Not enough reasons yet</h2>
        <p className="text-[#6c768a] mt-[5px] mb-0 text-sm">
          You gave a reason for {data.with_reason} of your last {data.wrong} wrong answers. Pick a reason after {data.needed} more wrong {data.needed === 1 ? "answer" : "answers"} to see your pattern.
        </p>
      </section>
    );
  }
  const maximum = Math.max(...data.bars.map((bar) => bar.count), 1);
  return (
    <section className={CARD} aria-labelledby="misses-title" id="mistake-patterns">
      <p className={EYEBROW}>WHY YOU MISS</p>
      <h2 className={H2} id="misses-title">Your own reasons for your last {data.wrong} wrong answers</h2>
      <div className="grid grid-cols-[1.45fr_1fr] gap-10 mt-4 items-start max-[900px]:gap-6 max-[900px]:grid-cols-1">
        <ul className="list-none m-0 p-0 grid gap-[9px] [&_li]:grid [&_li]:grid-cols-[170px_1fr_18px] [&_li]:items-center [&_li]:gap-3 [&_li]:text-sm [&_li]:leading-[1.2] max-[640px]:[&_li]:grid-cols-[122px_1fr_18px] max-[640px]:[&_li]:gap-2 max-[640px]:[&_li]:text-xs">
          {data.bars.map((bar, i) => (
            <li key={bar.code}>
              <span>{bar.label}</span>
              <div className={BAR} aria-hidden="true"><span data-tone={bar.code === "none" ? "muted" : i === 0 ? "focus" : "blue"} style={{ width: `${(bar.count / maximum) * 100}%` }} /></div>
              <strong>{bar.count}</strong>
            </li>
          ))}
        </ul>
        {data.top && (
          <aside className="bg-[#fce7ee] p-4.5 rounded-2xl [&_h3]:text-[#b51b43] [&_h3]:text-base [&_h3]:font-bold [&_h3]:mt-0 [&_h3]:mb-1.5 [&_p]:mt-0 [&_p]:mb-3 [&_p]:leading-normal">
            <h3>Most common: {data.top.label} ({data.top.count} of {data.wrong})</h3>
            <p>{data.top.action}</p>
            <Link className="text-[#ac1c43] font-bold underline" href="/mistake-log">See patterns in the Mistake Log →</Link>
          </aside>
        )}
      </div>
    </section>
  );
}
