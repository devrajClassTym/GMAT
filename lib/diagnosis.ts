/**
 * Shapes of the diagnosis report and onboarding answers as the server sends
 * them. Every status, count and recommendation is decided on the server by the
 * rules (rule 2); the browser only displays them.
 */
export type SkillStatus = "not_enough_data" | "focus_area" | "watch" | "solid";
export type Evidence = "not_enough_data" | "early_signal" | "established";

export type ReportArea = {
  id: string;
  kind: "skill" | "family";
  name: string;
  section: string;
  questions: number;
  answered: number;
  correct: number;
  percent: number | null;
  status: SkillStatus;
  evidence: Evidence;
};

export type DiagnosisReport = {
  session_id: string;
  form_id: string | null;
  form_label: string;
  completed_at: string | null;
  correct: number;
  answered: number;
  total_questions: number;
  unanswered: number;
  timed_out: boolean;
  elapsed_ms: number;
  areas_assessed: number;
  sections: { section: string; name: string; questions: number; answered: number; correct: number; areas: ReportArea[] }[];
  observed_strengths: string[];
  focus: { area_id: string; name: string; status: SkillStatus; evidence: Evidence; reason: string } | null;
  keep_stretching: boolean;
  recommendation: { title: string; text: string; button: string };
  disclaimer: string;
};

export const STATUS_LABELS: Record<SkillStatus, string> = {
  focus_area: "Focus area",
  watch: "Watch",
  solid: "Solid",
  not_enough_data: "Not enough data",
};

export type Onboarding = {
  target_score: number | null;
  exam_date: string | null;
  weekly_study_time: WeeklyStudyTime | null;
  completed: boolean;
};

export type WeeklyStudyTime = "under_5" | "5_10" | "10_15" | "15_plus";

export const WEEKLY_STUDY_TIMES: { value: WeeklyStudyTime; label: string }[] = [
  { value: "under_5", label: "Under 5 hours" },
  { value: "5_10", label: "5 to 10 hours" },
  { value: "10_15", label: "10 to 15 hours" },
  { value: "15_plus", label: "15 hours or more" },
];

/** GMAT Focus scores run from 205 to 805 in steps of 10; targets start at 505. */
export const TARGET_SCORES = Array.from({ length: 31 }, (_, i) => 805 - i * 10);
