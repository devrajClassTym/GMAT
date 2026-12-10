/**
 * Exam Mode (Phase 6, D42) as the server sends it. The server holds the
 * questions, the deadline and every saved pick; the browser keeps only picks
 * that have not reached the server yet, so a refresh loses nothing (rule 8).
 */
import type { AnswerValue, StudentQuestion } from "./question";

export type ExamSectionOption = {
  id: string;
  name: string;
  questions: number;
  minutes: number;
  new_questions: number;
  available: boolean;
};

export type ExamOptions = {
  label: string;
  note: string;
  sections: ExamSectionOption[];
  running: { session_id: string; section: string | null; deadline_at: string | null; server_now: string } | null;
};

export type ExamItem = {
  position: number;
  question: StudentQuestion;
  flagged: boolean;
  /** Running exam: time already recorded on this question. */
  active_ms?: number;
  answer: { response: AnswerValue; saved_at: string; client_seq?: number; is_correct?: boolean } | null;
  reason?: { error_reason_code: string | null; guessed_correct: boolean | null };
};

export type ExamSession = {
  id: string;
  mode: "exam";
  status: "active" | "completed" | "abandoned";
  sections: string[] | null;
  target_count: number | null;
  time_limit_seconds: number | null;
  deadline_at: string | null;
  server_now: string;
  created_at: string;
  completed_at: string | null;
  label?: string;
  note?: string;
  questions: ExamItem[];
};

export type ExamResult = {
  session_id: string;
  label: string;
  note: string;
  section: string;
  section_name: string;
  status: string;
  completed_at: string | null;
  time_limit_seconds: number | null;
  time_used_ms: number | null;
  ended_by: "submitted" | "time_up";
  total: number;
  answered: number;
  correct: number;
  unanswered: number;
  skills: { skill_id: string; name: string; questions: number; based_on: number; correct: number; enough_data: boolean }[];
  follow_up: { skill_id: string; name: string; text: string; practice_href: string } | null;
  questions: {
    position: number;
    question_id: string;
    skill_name: string;
    question_type: string;
    answered: boolean;
    is_correct: boolean | null;
    active_ms: number | null;
    flagged: boolean;
    reason: { error_reason_code: string | null; guessed_correct: boolean | null } | null;
  }[];
};

/** A change not yet confirmed by the server. `seq` orders saves: the newest wins. */
export type PendingPick = { seq: number; response?: AnswerValue | null; flagged?: boolean };

const pendingKey = (sessionId: string) => `gmatExam:${sessionId}:pending`;
const placeKey = (sessionId: string) => `gmatExam:${sessionId}:index`;

export function readPending(sessionId: string): Record<string, PendingPick> {
  try {
    const value = JSON.parse(window.localStorage.getItem(pendingKey(sessionId)) ?? "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

export function writePending(sessionId: string, pending: Record<string, PendingPick>) {
  try {
    if (Object.keys(pending).length) window.localStorage.setItem(pendingKey(sessionId), JSON.stringify(pending));
    else window.localStorage.removeItem(pendingKey(sessionId));
  } catch {
    // Storage full or blocked: the save to the server still goes ahead.
  }
}

export function readPlace(sessionId: string): number {
  const n = Number(window.localStorage.getItem(placeKey(sessionId)));
  return Number.isInteger(n) && n >= 0 ? n : 0;
}

export function writePlace(sessionId: string, index: number) {
  try {
    window.localStorage.setItem(placeKey(sessionId), String(index));
  } catch {
    // Not important: the exam opens on question 1 instead.
  }
}

export function forgetExam(sessionId: string) {
  try {
    window.localStorage.removeItem(pendingKey(sessionId));
    window.localStorage.removeItem(placeKey(sessionId));
  } catch {
    // Nothing to do.
  }
}

/** Minutes, rounded, for summaries ("32 min"). */
export const minutesOf = (ms: number) => `${Math.max(0, Math.round(ms / 60_000))} min`;
