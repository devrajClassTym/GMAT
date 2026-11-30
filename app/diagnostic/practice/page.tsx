import { Suspense } from "react";
import type { Metadata } from "next";
import { RequireAuth } from "../../require-auth";
import { PracticeScreen } from "./practice-screen";

export const metadata: Metadata = { title: "Practice | GMAT Prep" };

async function PrivatePractice({
  searchParams,
}: PageProps<"/diagnostic/practice">) {
  const { section } = await searchParams;
  const query =
    typeof section === "string" ? `?${new URLSearchParams({ section })}` : "";
  return (
    <RequireAuth next={`/diagnostic/practice${query}`}>
      <PracticeScreen />
    </RequireAuth>
  );
}

export default function PracticePage(props: PageProps<"/diagnostic/practice">) {
  return (
    <Suspense fallback={<p role="status">Preparing practice…</p>}>
      <PrivatePractice {...props} />
    </Suspense>
  );
}
