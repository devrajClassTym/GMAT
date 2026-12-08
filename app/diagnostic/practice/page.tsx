import { Suspense } from "react";
import type { Metadata } from "next";
import { RequireAuth } from "../../require-auth";
import { PracticeScreen } from "./practice-screen";

export const metadata: Metadata = { title: "Practice | GMAT Prep" };

async function PrivatePractice({
  searchParams,
}: PageProps<"/diagnostic/practice">) {
  const params = await searchParams;
  const kept = Object.fromEntries(
    (["section", "topic", "skill"] as const).flatMap((key) =>
      typeof params[key] === "string" ? [[key, params[key] as string]] : [],
    ),
  );
  const query = Object.keys(kept).length ? `?${new URLSearchParams(kept)}` : "";
  return (
    <RequireAuth next={`/diagnostic/practice${query}`}>
      <PracticeScreen />
    </RequireAuth>
  );
}

export default function PracticePage(props: PageProps<"/diagnostic/practice">) {
  return (
    <Suspense fallback={<p role="status">...</p>}>
      <PrivatePractice {...props} />
    </Suspense>
  );
}
