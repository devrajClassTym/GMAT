import type { Metadata } from "next";
import { RequireAuth } from "../require-auth";
import { MistakeLog } from "./mistake-log";

export const metadata: Metadata = { title: "Mistake Log | GMAT Prep" };

export default function MistakeLogPage() {
  return (
    <RequireAuth next="/mistake-log">
      <MistakeLog />
    </RequireAuth>
  );
}
