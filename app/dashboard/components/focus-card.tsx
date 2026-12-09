import Link from "next/link";
import type { FocusCard as Focus } from "../../../lib/dashboard";

/** "Your focus right now" (rules doc, Ranking and the Focus card). */
export function FocusCard({ data }: { data: Focus }) {
  const title = data.state === "focus" || data.state === "keep_stretching" ? data.title : "Find your focus";
  return (
    <section className="rounded-3xl p-7.5 bg-[#d51d4c] text-white grid grid-cols-[1.8fr_1fr] items-center gap-12 min-h-60.5 max-[900px]:gap-6 max-[900px]:grid-cols-[1.5fr_1fr] max-[640px]:grid-cols-1 max-[640px]:p-6 max-[640px]:rounded-[20px]" aria-labelledby="focus-title">
      <div className={data.state === "focus" && data.next ? "" : "col-span-full"}>
        <p className="text-[11px] font-[750] tracking-[1.5px] text-white mt-0 mb-1">YOUR FOCUS RIGHT NOW</p>
        <h1 className="text-[clamp(28px,3.2vw,40px)] leading-[1.15] font-[750] tracking-[-1.3px] mt-1.5 mb-2" id="focus-title">{title}</h1>
        <p className="text-base leading-normal max-w-133.75 m-0 max-[640px]:text-[15px]">{data.text}</p>
        <div className="flex gap-4 items-center mt-5 flex-wrap max-[640px]:gap-3.5">
          <Link className="bg-white text-[#b51b43] py-[13px] px-[23px] rounded-[13px] font-bold text-[15px] hover:bg-[#fff0f4]" href={data.href}>{data.action}</Link>
          {data.state !== "empty" && <Link className="underline underline-offset-2" href="/diagnostic/practice">Choose my own</Link>}
        </div>
      </div>
      {data.state === "focus" && data.next && (
        <aside className="bg-white text-[#1e335f] p-4.5 border border-[#f4d4dd] rounded-2xl">
          <p className="text-[10px] font-[750] tracking-[1.5px] text-[#6c768a] mt-0 mb-1">NEXT UP</p>
          <h2 className="text-base font-bold my-[3px]">{data.next.title}</h2>
          <p className="text-[13px] text-[#6c768a] m-0">
            {data.next.correct} of {data.next.based_on} correct. Starts after {data.title} moves up.
          </p>
        </aside>
      )}
    </section>
  );
}
