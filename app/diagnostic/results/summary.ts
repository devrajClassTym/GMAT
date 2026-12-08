import { sectionName, typeName } from "../../../lib/question";
import type { ServerSession, SessionItem } from "../attempt";

type Finished = ServerSession & { questions: SessionItem[] };

/**
 * Describe the fixed blueprint from the server's marking (rule 2); never infer
 * mastery from a single item. Right or wrong comes from the server once the
 * diagnostic has ended; the browser never holds the answer key (rule 1).
 */
export function summarize(session: Finished) {
  const count = (items: SessionItem[]) => {
    const submitted = items.filter(item => item.answer !== null);
    const correct = submitted.filter(item => item.answer?.is_correct === true).length;
    return {
      total: items.length,
      submitted: submitted.length,
      correct,
      incorrect: submitted.length - correct,
      unanswered: items.length - submitted.length,
    };
  };
  const sections = [...new Set(session.questions.map(item => item.question.section))].map(section => {
    const items = session.questions.filter(item => item.question.section === section);
    const skills = [...new Set(items.map(item => item.question.question_type))].map(type => ({
      topic: typeName(type),
      ...count(items.filter(item => item.question.question_type === type)),
    }));
    return { section: sectionName(section), sectionId: section, ...count(items), skills };
  });
  const started = Date.parse(session.created_at);
  const ended = session.completed_at ? Date.parse(session.completed_at) : started;
  return { ...count(session.questions), sections, elapsedMs: Math.max(0, ended - started) };
}
