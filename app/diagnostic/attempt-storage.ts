/**
 * Small, non-authoritative notes kept in this browser: which diagnostic is in
 * progress, unsent choices and answers waiting to be saved. Losing them never
 * loses a saved answer; those live on the server.
 */
import type { AnswerValue } from "../../lib/question";

const SESSION_KEY = "gmat-diagnostic-session";
const localKey = (id: string) => `gmat-diagnostic-local-${id}`;

export type LocalNotes = {
  currentIndex: number;
  drafts: Record<string, AnswerValue>;
  pending: Record<string, { clientAttemptId: string; response: AnswerValue }>;
  activeMs: Record<string, number>;
};

const empty = (): LocalNotes => ({ currentIndex: 0, drafts: {}, pending: {}, activeMs: {} });

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch { return false; }
}

export const readSessionId = () => read(SESSION_KEY);
export const saveSessionId = (id: string | null) => write(SESSION_KEY, id);

/**
 * "Not you? Start a new diagnostic" on a shared computer: the next start asks the
 * server for a fresh diagnostic instead of resuming this browser's one.
 */
const RESTART_KEY = "gmat-diagnostic-restart";
export function requestRestart() {
  saveSessionId(null);
  try { sessionStorage.setItem(RESTART_KEY, "1"); } catch { /* the server resumes the old one instead */ }
}
export function takeRestartRequest(): boolean {
  try {
    const asked = sessionStorage.getItem(RESTART_KEY) === "1";
    sessionStorage.removeItem(RESTART_KEY);
    return asked;
  } catch { return false; }
}

export function readNotes(id: string): LocalNotes {
  try {
    const data = JSON.parse(read(localKey(id)) ?? "null");
    if (!data || typeof data !== "object") return empty();
    return {
      currentIndex: Number.isInteger(data.currentIndex) ? data.currentIndex : 0,
      drafts: data.drafts && typeof data.drafts === "object" ? data.drafts : {},
      pending: data.pending && typeof data.pending === "object" ? data.pending : {},
      activeMs: data.activeMs && typeof data.activeMs === "object" ? data.activeMs : {},
    };
  } catch { return empty(); }
}
export const saveNotes = (id: string, notes: LocalNotes) => write(localKey(id), JSON.stringify(notes));
export const clearNotes = (id: string) => write(localKey(id), null);
