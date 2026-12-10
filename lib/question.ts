/** The question shape the server sends before an answer is submitted (no answers inside). */
export type Choice = { id: string; text: string };

export type QuestionResponse =
  | { format: "single_choice"; options: Choice[] }
  | { format: "row_choice"; columns: Choice[]; rows: Choice[] }
  | { format: "two_part"; columns: Choice[]; options: Choice[] }
  | { format: "dropdowns"; blanks: { id: string; options: Choice[] }[] };

export type Stimulus = {
  id: string;
  kind: "text" | "table" | "statements" | "chart";
  title?: string;
  content?: string;
  statements?: (string | { id?: string; text: string })[];
  table?: { columns: string[]; rows: string[][] };
  /** image_id is set when the server holds the chart image (GET /bank/assets/:image_id). */
  chart?: { alt_text: string; image_available: boolean; image_id?: string };
};

export type StudentQuestion = {
  question_id: string;
  content_version: number;
  section: string;
  question_type: string;
  instructions: string;
  stem: string;
  stimuli: Stimulus[];
  response: QuestionResponse;
  chart_image_missing: boolean;
};

/** What the student picked. Same shape the server checks. */
export type AnswerValue =
  | { option_id: string }
  | { selections: { target_id: string; option_id: string }[] };

export function targets(response: QuestionResponse): string[] {
  switch (response.format) {
    case "single_choice": return [];
    case "row_choice": return response.rows.map(row => row.id);
    case "two_part": return response.columns.map(column => column.id);
    case "dropdowns": return response.blanks.map(blank => blank.id);
  }
}

/** True when every part of the question has an answer, so it can be submitted. */
export function isComplete(question: StudentQuestion, value: AnswerValue | null): boolean {
  if (!value) return false;
  if (question.response.format === "single_choice") return "option_id" in value;
  if (!("selections" in value)) return false;
  const chosen = new Set(value.selections.map(s => s.target_id));
  return targets(question.response).every(id => chosen.has(id));
}

/** Returns a new answer with one part changed. */
export function choose(question: StudentQuestion, value: AnswerValue | null, target: string | null, optionId: string): AnswerValue {
  if (question.response.format === "single_choice" || target === null) return { option_id: optionId };
  const current = value && "selections" in value ? value.selections : [];
  return { selections: [...current.filter(s => s.target_id !== target), { target_id: target, option_id: optionId }] };
}

export function picked(value: AnswerValue | null, target: string | null): string | null {
  if (!value) return null;
  if (target === null) return "option_id" in value ? value.option_id : null;
  return "selections" in value ? value.selections.find(s => s.target_id === target)?.option_id ?? null : null;
}

const SECTION_NAMES: Record<string, string> = {
  quantitative_reasoning: "Quantitative Reasoning",
  verbal_reasoning: "Verbal Reasoning",
  data_insights: "Data Insights",
};
export const SECTIONS = Object.keys(SECTION_NAMES);
export const sectionName = (id: string) => SECTION_NAMES[id] ?? id;

const TYPE_NAMES: Record<string, string> = {
  problem_solving: "Problem Solving",
  critical_reasoning: "Critical Reasoning",
  reading_comprehension: "Reading Comprehension",
  data_sufficiency: "Data Sufficiency",
  two_part_analysis: "Two-Part Analysis",
  multi_source_reasoning: "Multi-Source Reasoning",
  table_analysis: "Table Analysis",
  graphics_interpretation: "Graphics Interpretation",
};
export const typeName = (id: string) => TYPE_NAMES[id] ?? id;

/** A readable version of an answer, for review screens. */
export function describeAnswer(question: StudentQuestion, value: AnswerValue | null): string {
  if (!value) return "Not answered";
  const r = question.response;
  if ("option_id" in value) {
    const options = r.format === "single_choice" ? r.options : [];
    const text = options.find(o => o.id === value.option_id)?.text;
    return text ? `${value.option_id}. ${text}` : value.option_id;
  }
  return value.selections.map(({ target_id, option_id }) => {
    switch (r.format) {
      case "row_choice":
        return `${r.rows.find(x => x.id === target_id)?.text ?? target_id}: ${r.columns.find(x => x.id === option_id)?.text ?? option_id}`;
      case "two_part":
        return `${r.columns.find(x => x.id === target_id)?.text ?? target_id}: ${r.options.find(x => x.id === option_id)?.text ?? option_id}`;
      case "dropdowns": {
        const index = r.blanks.findIndex(x => x.id === target_id);
        return `Blank ${index + 1}: ${r.blanks[index]?.options.find(x => x.id === option_id)?.text ?? option_id}`;
      }
      default:
        return option_id;
    }
  }).join(" · ");
}
