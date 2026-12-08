"use client";

import { useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { PracticeSetup } from "./practice-setup";
import { PRACTICE_KEY, PracticeRound, type PracticeStart } from "./practice-round";

const noSubscription = () => () => {};
function readSavedRound(): string | null {
  try { return localStorage.getItem(PRACTICE_KEY); } catch { return null; }
}

export function PracticeScreen() {
  const params = useSearchParams();
  // After a refresh, pick up the round that is still in progress (undefined while rendering on the server).
  const saved = useSyncExternalStore(noSubscription, readSavedRound, () => undefined);
  const [chosen, setChosen] = useState<PracticeStart | null | undefined>(undefined);

  if (saved === undefined) return <p role="status">...</p>;
  const start = chosen !== undefined ? chosen : saved ? { kind: "resume" as const, sessionId: saved } : null;
  return start ? (
    <PracticeRound key={start.kind === "resume" ? start.sessionId : "new"} start={start} onReset={() => setChosen(null)} />
  ) : (
    <PracticeSetup
      key={`${params.get("section")}|${params.get("topic")}|${params.get("skill")}`}
      section={params.get("section")}
      topic={params.get("topic")}
      skill={params.get("skill")}
      onStart={settings => setChosen({ kind: "new", settings })}
    />
  );
}
