"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api";
import type { DashboardData } from "../../lib/dashboard";
import { AppHeader } from "./components/app-header";
import { FocusCard } from "./components/focus-card";
import { SHELL, StatusMessage } from "./components/page-shell";
import { RecentSessions } from "./components/recent-sessions";
import { SectionOverview } from "./components/section-overview";
import { SkillMap } from "./components/skill-map";
import { WhyYouMiss } from "./components/why-you-miss";

/** The dashboard on real data (Phase 5): every number comes from the server. */
export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await api<DashboardData>("/dashboard"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your dashboard.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    void load();
  }, [load]);

  return (
    <div className={SHELL}>
      <AppHeader current="/dashboard" mistakeCount={data?.mistake_count ?? null} />
      <main className="max-w-295 pt-7.5 px-6 pb-18 mx-auto grid grid-cols-[minmax(0,1fr)] gap-6 max-[640px]:pt-5 max-[640px]:px-4 max-[640px]:pb-10 max-[640px]:gap-5">
        {error ? (
          <StatusMessage onRetry={() => void load()}>{error}</StatusMessage>
        ) : !data ? (
          <StatusMessage>Loading your dashboard…</StatusMessage>
        ) : (
          <>
            <FocusCard data={data.focus} />
            {data.first_attempts > 0 && (
              <>
                <SectionOverview data={data.sections} />
                <SkillMap data={data.skills} />
                <WhyYouMiss data={data.why_you_miss} />
              </>
            )}
            <RecentSessions data={data.recent_sessions} />
            <p className="text-[#6c768a] text-xs mt-2.5 mb-0">
              Based on {data.first_attempts} first {data.first_attempts === 1 ? "answer" : "answers"}. Skills use each skill&apos;s last 10 answers, sections the last 20; repeats are left out. Accuracy is not a GMAT score prediction.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
