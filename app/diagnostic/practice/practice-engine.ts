/** Practice round settings. Questions are chosen and marked by the server. */
export type Timing = "untimed" | "round" | "question";
export type Settings = {
  /** Topic ids from GET /practice/options; null means all topics. */
  topics: string[] | null;
  /** "Practice this" on the Focus card: one skill and the rest of its section. */
  skill?: string | null;
  /** D3: 10, 20 (default) or unlimited. */
  length: 10 | 20 | "unlimited";
  timing: Timing;
  seconds: number;
};

/** Setup options from the server (Screen 6). */
export type PracticeOptions = {
  topics: {
    id: string;
    name: string;
    section: string;
    section_name: string;
    live: number;
    unseen: number;
    skills: { skill_id: string; name: string; live: number; unseen: number; running_low: boolean }[];
  }[];
  has_history: boolean;
  low_unseen_threshold: number;
};

/** End-of-round summary from the server (first attempts only, rule 10). */
export type RoundSummary = {
  answered: number;
  correct: number;
  timed_out: number;
  repeats: number;
  questions: {
    position: number;
    question_id: string;
    skill_id: string;
    skill_name: string;
    result: "correct" | "incorrect" | "timed_out" | "not_answered";
    is_repeat: boolean;
    error_reason_code: string | null;
    guessed_correct: boolean | null;
    earlier_attempts: { at: string; is_correct: boolean }[];
  }[];
  skills: {
    skill_id: string;
    name: string;
    this_round: { answered: number; correct: number; repeats: number };
    based_on: number;
    correct: number;
    percent: number | null;
    status: "not_enough_data" | "focus_area" | "watch" | "solid";
    unseen_left: number;
    running_low: boolean;
  }[];
};
