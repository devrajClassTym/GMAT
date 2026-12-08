"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, isNetworkError } from "../../../lib/api";
import { isComplete, type AnswerValue } from "../../../lib/question";
import type { SaveState, ServerSession, SessionItem } from "../attempt";
import { readNotes, readSessionId, saveNotes, saveSessionId, takeRestartRequest, type LocalNotes } from "../attempt-storage";

type Loaded = { session: ServerSession & { questions: SessionItem[] }; offsetMs: number };

async function loadOrStart(): Promise<Loaded> {
  const restart = takeRestartRequest();
  const known = restart ? null : readSessionId();
  const startedAt = Date.now();
  if (known) {
    try {
      const session = await api<Loaded["session"]>(`/sessions/${known}`);
      return { session, offsetMs: Date.parse(session.server_now) - (startedAt + Date.now()) / 2 };
    } catch (error) {
      // 404: not this browser's any more; 410: expired. Either way, start (or resume) on the server.
      if (!(error instanceof ApiError && (error.status === 404 || error.status === 410))) throw error;
    }
  }
  let created: ServerSession;
  try {
    // The server resumes a diagnostic this browser already has, unless the student asked to start over.
    created = await api<ServerSession>("/sessions", { body: { mode: "diagnostic", ...(restart ? { restart: true } : {}) } });
  } catch (error) {
    // A signed-in student who already took it is shown that result instead.
    if (error instanceof ApiError && error.code === "diagnostic_already_taken" && typeof error.data?.session_id === "string") {
      saveSessionId(error.data.session_id);
      const session = await api<Loaded["session"]>(`/sessions/${error.data.session_id}`);
      return { session, offsetMs: 0 };
    }
    throw error;
  }
  saveSessionId(created.id);
  const session = await api<Loaded["session"]>(`/sessions/${created.id}`);
  return { session, offsetMs: Date.parse(session.server_now) - Date.now() };
}

export function useDiagnostic() {
  const router = useRouter();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState("");
  const [notes, setNotes] = useState<LocalNotes | null>(null);
  const [saves, setSaves] = useState<Record<string, SaveState>>({});
  const [now, setNow] = useState(0); // set once the session loads (no clock reads while prerendering)
  const [ending, setEnding] = useState(false);
  const live = useRef<{ loaded: Loaded | null; notes: LocalNotes | null; ended: boolean }>({ loaded: null, notes: null, ended: false });

  const updateNotes = useCallback((change: (n: LocalNotes) => LocalNotes) => {
    const current = live.current.notes;
    const id = live.current.loaded?.session.id;
    if (!current || !id) return;
    const next = change(current);
    live.current.notes = next;
    saveNotes(id, next);
    setNotes(next);
  }, []);

  const setItemAnswer = useCallback((questionId: string, answer: SessionItem["answer"]) => {
    const current = live.current.loaded;
    if (!current) return;
    const next = { ...current, session: { ...current.session, questions: current.session.questions.map(item =>
      item.question.question_id === questionId ? { ...item, answer } : item) } };
    live.current.loaded = next;
    setLoaded(next);
  }, []);

  const send = useCallback(async (questionId: string, clientAttemptId: string, response: AnswerValue) => {
    const sessionId = live.current.loaded?.session.id;
    if (!sessionId) return;
    setSaves(s => ({ ...s, [questionId]: { status: "saving", clientAttemptId, response } }));
    const notes = live.current.notes;
    const activeMs = Math.round(notes?.activeMs[questionId] ?? 0);
    try {
      const saved = await api<{ saved_at: string }>(`/sessions/${sessionId}/answers`, {
        body: { question_id: questionId, client_attempt_id: clientAttemptId, response, active_ms: activeMs },
      });
      setItemAnswer(questionId, { client_attempt_id: clientAttemptId, response, saved_at: saved.saved_at });
      setSaves(s => ({ ...s, [questionId]: { status: "saved" } }));
      updateNotes(n => {
        const pending = { ...n.pending };
        delete pending[questionId];
        return { ...n, pending };
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Already answered elsewhere or the time is up: reload what the server has.
        const fresh = await api<Loaded["session"]>(`/sessions/${sessionId}`).catch(() => null);
        if (fresh) {
          const next = { ...live.current.loaded!, session: fresh };
          live.current.loaded = next;
          setLoaded(next);
          if (fresh.status !== "active") router.replace("/diagnostic/results");
        }
        setSaves(s => ({ ...s, [questionId]: { status: "saved" } }));
        return;
      }
      const message = isNetworkError(error)
        ? "Not saved yet. Check your connection and retry."
        : (error as Error).message;
      setSaves(s => ({ ...s, [questionId]: { status: "failed", clientAttemptId, response, error: message } }));
    }
  }, [router, setItemAnswer, updateNotes]);

  // Load the session, then resend anything that was waiting to be saved.
  useEffect(() => {
    let cancelled = false;
    loadOrStart().then(result => {
      if (cancelled) return;
      if (result.session.status !== "active") { router.replace("/diagnostic/results"); return; }
      const stored = readNotes(result.session.id);
      const answered = new Set(result.session.questions.filter(q => q.answer).map(q => q.question.question_id));
      const pending = Object.fromEntries(Object.entries(stored.pending).filter(([id]) => !answered.has(id)));
      const notes = { ...stored, pending, currentIndex: Math.min(stored.currentIndex, result.session.questions.length - 1) };
      live.current = { loaded: result, notes, ended: false };
      setNow(Date.now());
      setLoaded(result);
      setNotes(notes);
      for (const [questionId, p] of Object.entries(pending)) void send(questionId, p.clientAttemptId, p.response);
    }).catch(error => {
      if (!cancelled) setLoadError(error instanceof Error ? error.message : "Could not load your diagnostic.");
    });
    return () => { cancelled = true; };
  }, [router, send]);

  const finish = useCallback(async () => {
    const sessionId = live.current.loaded?.session.id;
    if (!sessionId || live.current.ended) return;
    live.current.ended = true;
    setEnding(true);
    try {
      await api(`/sessions/${sessionId}/complete`, { body: {} });
      router.replace("/diagnostic/results");
    } catch (error) {
      live.current.ended = false;
      setEnding(false);
      setLoadError(error instanceof Error ? error.message : "Could not finish. Please try again.");
    }
  }, [router]);

  // Clock and active-time tracking (time counts only while this tab is visible and focused).
  useEffect(() => {
    if (!loaded) return;
    let last = performance.now();
    const interval = window.setInterval(() => {
      const t = performance.now();
      const elapsed = t - last;
      last = t;
      setNow(Date.now());
      const state = live.current;
      if (!state.loaded || !state.notes || state.ended) return;
      const deadline = Date.parse(state.loaded.session.deadline_at ?? "") - state.loaded.offsetMs;
      if (Date.now() >= deadline) { void finish(); return; }
      if (document.visibilityState === "visible" && document.hasFocus()) {
        const item = state.loaded.session.questions[state.notes.currentIndex];
        if (item && !item.answer) {
          const id = item.question.question_id;
          updateNotes(n => ({ ...n, activeMs: { ...n.activeMs, [id]: (n.activeMs[id] ?? 0) + elapsed } }));
        }
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [loaded, finish, updateNotes]);

  const items = loaded?.session.questions ?? [];
  const currentIndex = notes?.currentIndex ?? 0;
  const current = items[currentIndex];
  const deadline = loaded ? Date.parse(loaded.session.deadline_at ?? "") - loaded.offsetMs : 0;

  return {
    ready: Boolean(loaded && notes),
    loadError,
    items,
    currentIndex,
    current,
    draft: current ? (current.answer?.response ?? notes?.drafts[current.question.question_id] ?? null) : null,
    saves,
    remainingMs: Math.max(0, deadline - now),
    ending,
    select: (value: AnswerValue) => {
      if (!current || current.answer || saves[current.question.question_id]?.status === "saving") return;
      const id = current.question.question_id;
      updateNotes(n => ({ ...n, drafts: { ...n.drafts, [id]: value } }));
    },
    submit: () => {
      if (!current || current.answer) return;
      const id = current.question.question_id;
      const state = saves[id];
      if (state?.status === "saving") return; // double click
      const response = notes?.drafts[id];
      if (!response || !isComplete(current.question, response)) return;
      // A retry of the same answer reuses its id, so the server saves it only once.
      const retry = state?.status === "failed" && JSON.stringify(state.response) === JSON.stringify(response);
      const clientAttemptId = retry ? state.clientAttemptId : crypto.randomUUID();
      updateNotes(n => ({ ...n, pending: { ...n.pending, [id]: { clientAttemptId, response } } }));
      void send(id, clientAttemptId, response);
    },
    navigate: (index: number) => {
      if (index < 0 || index >= items.length) return;
      updateNotes(n => ({ ...n, currentIndex: index }));
    },
    finish,
  };
}
