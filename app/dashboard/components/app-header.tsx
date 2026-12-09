"use client";

import Link from "next/link";
import { useAuthUser } from "../../auth-session";
import { signOut } from "../../../lib/auth";
import { initialsOf } from "../../../lib/dashboard";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/diagnostic/practice", label: "Practice" },
  { href: "/exam", label: "Exam" },
  { href: "/mistake-log", label: "Mistake Log" },
];

/** Top bar of the dashboard and Mistake Log (D7: Mistake Log is a top-level item). */
export function AppHeader({ current, mistakeCount }: { current: string; mistakeCount: number | null }) {
  const user = useAuthUser();
  return (
    <header className="bg-white border-b border-[#e5eaf3]">
      <div className="max-w-295 min-h-17 px-6 py-3 mx-auto flex items-center gap-6 max-[640px]:px-4 max-[640px]:py-3.5 max-[640px]:gap-3 max-[640px]:flex-wrap">
        <Link className="text-[23px] font-[750] tracking-[-.6px] whitespace-nowrap [&_span]:font-normal" href="/">GMAT<span>prep</span></Link>
        <nav className="flex items-center gap-2 font-semibold text-[#4e5b75] [&_a]:px-4 [&_a]:py-[11px] [&_a]:border [&_a]:border-transparent [&_a]:rounded-xl [&_a]:whitespace-nowrap [&_a[aria-current]]:bg-[#fce7ed] [&_a[aria-current]]:border-[#f5c3d0] [&_a[aria-current]]:text-[#b51b43] [&_a:hover]:bg-[#fce7ed] max-[900px]:gap-0 max-[900px]:[&_a]:p-2.5 max-[640px]:order-3 max-[640px]:w-full max-[640px]:justify-between max-[640px]:text-xs max-[640px]:[&_a]:px-2 max-[640px]:[&_a]:py-[9px]" aria-label="Main navigation">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} aria-current={link.href === current ? "page" : undefined}>
              {link.label}
              {link.href === "/mistake-log" && mistakeCount !== null && mistakeCount > 0 && (
                <span className="bg-[#d51d4c] text-white rounded-[20px] px-[7px] py-px ml-1 text-xs" aria-label={`${mistakeCount} mistakes`}>{mistakeCount}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 shrink-0">
          {user && (
            <button type="button" onClick={() => void signOut()} className="text-xs font-semibold text-[#4e5b75] px-3 py-2 rounded-lg hover:bg-[#f1f4fa] cursor-pointer">Sign out</button>
          )}
          <span className="size-10.5 rounded-full grid place-items-center bg-[#1e335f] text-white font-bold" aria-label={user?.name ?? "Account"}>{initialsOf(user?.name)}</span>
        </div>
      </div>
    </header>
  );
}
