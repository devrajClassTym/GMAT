/**
 * Diagnostic session as the server sees it. The server is the source of
 * truth: it holds the questions, the saved answers and the deadline. The
 * browser only keeps unsent choices so a refresh loses nothing (rule 8).
 */
import type { AnswerValue, StudentQuestion } from "../../lib/question";

export type SavedAnswer = {
  client_attempt_id: string;
  response: AnswerValue;
  saved_at: string;
  /** Only present once the session has ended. */
  is_correct?: boolean;
};

export type SessionItem = {
  position: number;
  question: StudentQuestion;
  answer: SavedAnswer | null;
  /** When the server served it (practice per-question timer). */
  served_at?: string;
  /** Practice: the per-question timer ran out before an answer was saved. */
  timed_out?: boolean;
  /** Practice: the reason or guess flag the student gave after answering. */
  reason?: { error_reason_code: string | null; guessed_correct: boolean | null };
};

export type ServerSession = {
  id: string;
  mode: "diagnostic" | "practice" | "exam";
  status: "active" | "completed" | "abandoned";
  form_id: string | null;
  target_count: number | null;
  deadline_at: string | null;
  server_now: string;
  created_at: string;
  completed_at: string | null;
  sections: string[] | null;
  /** Practice: chosen topics (null when started from a skill or the report). */
  topics?: string[] | null;
  /** Practice: the plan's slots, e.g. "10 from Algebra and equations". */
  plan?: { label: string; skills: string[]; count: number }[] | null;
  timing?: "untimed" | "round" | "question";
  time_limit_seconds?: number | null;
  /** An anonymous diagnostic: results are held until sign-up or sign-in claims it (rule 11). */
  needs_account?: boolean;
  /** After this time an unclaimed diagnostic can no longer be claimed. */
  claim_expires_at?: string | null;
  questions?: SessionItem[];
};

/** Saving state of one answer, shown next to the question (rule 8). */
export type SaveState =
  | { status: "saving"; clientAttemptId: string; response: AnswerValue }
  | { status: "failed"; clientAttemptId: string; response: AnswerValue; error: string }
  | { status: "saved" };

export const DIAGNOSTIC_MINUTES = 30;

export function formatTime(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
