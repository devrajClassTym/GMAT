import Link from "next/link";
import data from "./data/dashboard.json";
import { FocusCard } from "./components/focus-card";
import { SectionOverview } from "./components/section-overview";
import { SkillMap } from "./components/skill-map";
import { WhyYouMiss } from "./components/why-you-miss";
import { RecentSessions } from "./components/recent-sessions";

export function Dashboard() {
  return (
    <div className="min-h-screen bg-[#f6f8fc] text-[#1e335f] font-[Arial,Helvetica,sans-serif] text-sm leading-[1.4] scheme-light [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-[#3d5bab] [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-[#3d5bab] [&_button:focus-visible]:outline-offset-4">
      <header className="bg-white border-b border-[#e5eaf3]">
        <div className="max-w-295 min-h-17 px-6 py-3 mx-auto flex items-center gap-6 max-[640px]:px-4 max-[640px]:py-3.5 max-[640px]:gap-3 max-[640px]:flex-wrap">
          <Link className="text-[23px] font-[750] tracking-[-.6px] whitespace-nowrap [&_span]:font-normal" href="/">GMAT<span>prep</span></Link>
          <nav className="flex items-center gap-2 font-semibold text-[#4e5b75] [&_a]:px-4 [&_a]:py-[11px] [&_a]:border [&_a]:border-transparent [&_a]:rounded-xl [&_a]:whitespace-nowrap [&_a[aria-current]]:bg-[#fce7ed] [&_a[aria-current]]:border-[#f5c3d0] [&_a[aria-current]]:text-[#b51b43] [&_a:hover]:bg-[#fce7ed] max-[900px]:gap-0 max-[900px]:[&_a]:p-2.5 max-[640px]:order-3 max-[640px]:w-full max-[640px]:justify-between max-[640px]:text-xs max-[640px]:[&_a]:px-2 max-[640px]:[&_a]:py-[9px]" aria-label="Main navigation">
            <Link href="/dashboard" aria-current="page">Dashboard</Link>
            <Link href="/diagnostic/practice">Practice</Link>
            <Link href="/exam">Exam</Link>
            <Link href="/mistake-log">Mistake Log <span className="bg-[#d51d4c] text-white rounded-[20px] px-[7px] py-px ml-1 text-xs">{data.profile.mistakeCount}</span></Link>
          </nav>
          <span className="ml-auto size-10.5 rounded-full grid place-items-center bg-[#1e335f] text-white font-bold shrink-0" aria-label={data.profile.name}>{data.profile.initials}</span>
        </div>
      </header>
      <main className="max-w-295 pt-7.5 px-6 pb-18 mx-auto grid gap-6 max-[640px]:pt-5 max-[640px]:px-4 max-[640px]:pb-10 max-[640px]:gap-5">
        <FocusCard data={data.focus} />
        <SectionOverview data={data.sections} />
        <SkillMap data={data.skillMap} />
        <WhyYouMiss data={data.whyYouMiss} />
        <RecentSessions data={data.review} />
        <p className="text-[#6c768a] text-xs mt-2.5 mb-0">{data.footer}</p>
      </main>
    </div>
  );
}
