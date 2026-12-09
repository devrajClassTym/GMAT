/**
 * Shapes of the dashboard, session review and Mistake Log responses (Phase 5).
 * Every number comes from the server, worked out from saved answers; the
 * browser only formats it.
 */
import type { SkillStatus } from "./diagnosis";

export type SectionStatus = "not_enough_yet" | "focus_area" | "watch" | "solid";
export type Trend = "up" | "flat" | "down" | null;
export type ReasonCode = "concept_gap" | "approach_unclear" | "execution_error" | "misread" | "time_pressure" | "guess";

export type FocusCard =
  | { state: "empty" | "build_evidence"; text: string; href: string; action: string }
  | { state: "keep_stretching"; title: string; text: string; href: string; action: string }
  | {
      state: "focus";
      skill_id: string;
      title: string;
      text: string;
      based_on: number;
      missed: number;
      href: string;
      action: string;
      next: { skill_id: string; title: string; correct: number; based_on: number } | null;
    };

export type SectionCard = {
  section: string;
  name: string;
  status: SectionStatus;
  based_on: number;
  correct: number;
  percent: number | null;
  answers_to_percent: number;
  sessions: { session_id: string; correct: number; answered: number }[];
};

export type SkillRow = {
  skill_id: string;
  name: string;
  section: string;
  status: SkillStatus;
  based_on: number;
  correct: number;
  percent: number | null;
  trend: Trend;
  missed: { question_id: string; topic: string | null; at: string; reason: ReasonCode | null }[];
  top_reason: ReasonCode | null;
  top_reason_count: number;
  practice_href: string;
};

export type WhyYouMiss = {
  wrong: number;
  with_reason: number;
  show: boolean;
  needed: number;
  bars: { code: ReasonCode | "none"; label: string; count: number }[];
  top: { code: ReasonCode; label: string; count: number; action: string } | null;
};

export type RecentSession = {
  session_id: string;
  mode: "diagnostic" | "practice" | "exam";
  completed_at: string;
  label: string;
  correct: number;
  answered: number;
  total: number;
  focused_on: string;
  top_reason: string | null;
};

export type DashboardData = {
  version: string;
  first_attempts: number;
  mistake_count: number;
  focus: FocusCard;
  sections: SectionCard[];
  skills: SkillRow[];
  why_you_miss: WhyYouMiss;
  recent_sessions: RecentSession[];
};

export type SessionReview = {
  session_id: string;
  mode: RecentSession["mode"];
  label: string;
  completed_at: string | null;
  median_ms: number | null;
  correct: number;
  answered: number;
  total: number;
  questions: {
    position: number;
    question_id: string;
    topic: string | null;
    skill_id: string;
    skill_name: string;
    result: "correct" | "incorrect" | "timed_out" | "not_answered";
    is_repeat: boolean;
    active_ms: number | null;
    pace: "fast" | "slow" | null;
    reason: ReasonCode | null;
    reason_label: string | null;
    solution_available: boolean;
  }[];
};

export type AnswerPart = { label: string | null; value: string };

export type Mistake = {
  attempt_id: string;
  session_id: string;
  mode: RecentSession["mode"];
  at: string;
  question_id: string;
  topic: string | null;
  skill_id: string;
  skill_name: string;
  section: string;
  your_answer: AnswerPart[];
  correct_answer: AnswerPart[];
  trap: string | null;
  reason: ReasonCode | null;
  reason_label: string;
  is_repeat: boolean;
  active_ms: number;
  mismatch: boolean;
};

export type MistakeLogData = {
  total: number;
  with_reason: number;
  median_ms: number | null;
  reasons: { code: ReasonCode; label: string }[];
  mistakes: Mistake[];
  patterns: {
    columns: { code: ReasonCode | "none"; label: string }[];
    rows: { skill_id: string; name: string; wrong: number; cells: { code: ReasonCode | "none"; count: number; highlight: boolean }[] }[];
    callouts: { skill_id: string; code: ReasonCode; count: number; wrong: number; text: string }[];
  };
};

export type Solution = {
  is_correct: boolean;
  steps: string[];
  explanation: string | null;
  your_choice_rationale: string | null;
};

export type Tone = "focus" | "watch" | "solid" | "muted";

export const SKILL_STATUS: Record<SkillStatus, { label: string; tone: Tone }> = {
  focus_area: { label: "Focus area", tone: "focus" },
  watch: { label: "Watch", tone: "watch" },
  solid: { label: "Solid", tone: "solid" },
  not_enough_data: { label: "Not enough data", tone: "muted" },
};

export const SECTION_STATUS: Record<SectionStatus, { label: string; tone: Tone }> = {
  focus_area: { label: "Focus area", tone: "focus" },
  watch: { label: "Watch", tone: "watch" },
  solid: { label: "Solid", tone: "solid" },
  not_enough_yet: { label: "Not enough yet", tone: "muted" },
};

export const TREND_LABELS: Record<Exclude<Trend, null>, string> = { up: "Up", flat: "Flat", down: "Down" };

/** "What to do" for a skill, from the action line of its most common reason (rules doc). */
export const REASON_ACTIONS: Record<ReasonCode, string> = {
  concept_gap: "Learn it first: review worked solutions, then practise.",
  approach_unclear: "Study the method, not just the answer.",
  execution_error: "Write each step; re-check the arithmetic.",
  misread: "Underline the ask; re-read the question before submitting.",
  time_pressure: "Do timed sets and practise pacing.",
  guess: "Study the concept before practising it again.",
};

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));

export function formatSeconds(ms: number | null): string {
  if (ms === null) return "–";
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

export const initialsOf = (name: string | undefined) =>
  (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("") || "?";
