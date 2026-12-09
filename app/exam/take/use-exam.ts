"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, isNetworkError } from "../../../lib/api";
import type { AnswerValue } from "../../../lib/question";
import {
  forgetExam,
  readPending,
  readPlace,
  writePending,
  writePlace,
  type ExamItem,
  type ExamSession,
  type PendingPick,
} from "../../../lib/exam";

export type SaveStatus = "saving" | "saved" | "failed";
type Pick = { response: AnswerValue | null; flagged: boolean };

/** Save counter: milliseconds, always rising, so the server keeps the newest save (even after a reload). */
let lastSeq = 0;
const nextSeq = () => (lastSeq = Math.max(Date.now(), lastSeq + 1));

/**
 * Runs one exam: the server's deadline, picks saved as they are made (newest
 * save wins), "Review later" flags, time per question, and finishing on submit
 * or when time is up. Nothing here knows right from wrong (FR-041).
 */
export function useExam(sessionId: string) {
  const router = useRouter();
  const [session, setSession] = useState<ExamSession | null>(null);
  const [offsetMs, setOffsetMs] = useState(0);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [saves, setSaves] = useState<Record<string, SaveStatus>>({});
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [ending, setEnding] = useState(false);
  const live = useRef({
    session: null as ExamSession | null,
    pending: {} as Record<string, PendingPick>,
    activeMs: {} as Record<string, number>,
    sentMs: {} as Record<string, number>,
    index: 0,
    ended: false,
  });

  const goToResult = useCallback(() => {
    forgetExam(sessionId);
    router.replace(`/exam/result?session=${sessionId}`);
  }, [router, sessionId]);

  /** Sends one question's waiting change (if any) plus its time on screen. */
  const send = useCallback(async (questionId: string) => {
    const state = live.current;
    // A newer change made while a save was on its way is sent straight after it.
    for (let round = 0; round < 3; round++) {
      if (!state.session || state.ended) return;
      const pending = state.pending[questionId];
      const activeMs = Math.round(state.activeMs[questionId] ?? 0);
      if (!pending && activeMs === (state.sentMs[questionId] ?? 0)) return;
      const seq = pending?.seq ?? nextSeq();
      setSaves((s) => ({ ...s, [questionId]: "saving" }));
      try {
        await api(`/sessions/${sessionId}/questions/${encodeURIComponent(questionId)}/exam-response`, {
          method: "PUT",
          body: {
            client_seq: seq,
            ...(pending && "response" in pending ? { response: pending.response } : {}),
            ...(pending && "flagged" in pending ? { flagged: pending.flagged } : {}),
            active_ms: activeMs,
          },
        });
      } catch (e) {
        if (e instanceof ApiError && e.code === "session_ended") {
          state.ended = true;
          goToResult();
          return;
        }
        setSaves((s) => ({ ...s, [questionId]: "failed" }));
        if (!isNetworkError(e)) setError((e as Error).message);
        return;
      }
      state.sentMs[questionId] = activeMs;
      if (state.pending[questionId]?.seq === seq) {
        delete state.pending[questionId];
        writePending(sessionId, state.pending);
      }
      if (!state.pending[questionId]) {
        setSaves((s) => ({ ...s, [questionId]: "saved" }));
        return;
      }
    }
  }, [goToResult, sessionId]);

  /** Records a change locally first (so a refresh keeps it), then saves it. */
  const change = useCallback((questionId: string, update: Partial<Pick>) => {
    const state = live.current;
    if (state.ended) return;
    const merged: PendingPick = { ...state.pending[questionId], ...update, seq: nextSeq() };
    state.pending[questionId] = merged;
    writePending(sessionId, state.pending);
    setPicks((p) => {
      const current = p[questionId] ?? { response: null, flagged: false };
      return { ...p, [questionId]: { ...current, ...update } };
    });
    void send(questionId);
  }, [send, sessionId]);

  // Load the exam, then resend anything that had not reached the server.
  useEffect(() => {
    let cancelled = false;
    const startedAt = Date.now();
    api<ExamSession>(`/sessions/${sessionId}`)
      .then((loaded) => {
        if (cancelled) return;
        if (loaded.mode !== "exam") { router.replace("/exam"); return; }
        if (loaded.status !== "active") { goToResult(); return; }
        const pending = readPending(sessionId);
        const fromServer: Record<string, Pick> = {};
        const activeMs: Record<string, number> = {};
        for (const item of loaded.questions) {
          const id = item.question.question_id;
          fromServer[id] = { response: item.answer?.response ?? null, flagged: item.flagged };
          activeMs[id] = item.active_ms ?? 0;
          const waiting = pending[id];
          if (waiting) fromServer[id] = { ...fromServer[id], ...("response" in waiting ? { response: waiting.response ?? null } : {}), ...("flagged" in waiting ? { flagged: Boolean(waiting.flagged) } : {}) };
        }
        const place = Math.min(readPlace(sessionId), loaded.questions.length - 1);
        live.current = { session: loaded, pending, activeMs, sentMs: { ...activeMs }, index: place, ended: false };
        setOffsetMs(Date.parse(loaded.server_now) - (startedAt + Date.now()) / 2);
        setNow(Date.now());
        setSession(loaded);
        setPicks(fromServer);
        setIndex(place);
        for (const id of Object.keys(pending)) void send(id);
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 404) { router.replace("/exam"); return; }
        setError(e instanceof Error ? e.message : "Could not load your exam.");
      });
    return () => { cancelled = true; };
  }, [goToResult, router, send, sessionId]);

  const finish = useCallback(async () => {
    const state = live.current;
    if (!state.session || state.ended) return;
    setEnding(true);
    // Last chance for waiting saves and time on screen, then end it on the server.
    await Promise.all(state.session.questions.map((q) => send(q.question.question_id)));
    state.ended = true;
    try {
      await api(`/sessions/${sessionId}/complete`, { body: {} });
      goToResult();
    } catch (e) {
      state.ended = false;
      setEnding(false);
      setError(e instanceof Error ? e.message : "Could not submit. Please try again.");
    }
  }, [goToResult, send, sessionId]);

  // Clock, time on the current question (only while the tab is in front), retries of failed saves.
  useEffect(() => {
    if (!session) return;
    let last = performance.now();
    let ticks = 0;
    const deadline = Date.parse(session.deadline_at ?? "") - offsetMs;
    const timer = window.setInterval(() => {
      const t = performance.now();
      const elapsed = t - last;
      last = t;
      setNow(Date.now());
      const state = live.current;
      if (state.ended) return;
      if (Date.now() >= deadline) { void finish(); return; }
      if (document.visibilityState === "visible" && document.hasFocus()) {
        const id = session.questions[state.index]?.question.question_id;
        if (id) state.activeMs[id] = (state.activeMs[id] ?? 0) + elapsed;
      }
      if (++ticks % 5 === 0) for (const id of Object.keys(state.pending)) void send(id);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session, offsetMs, finish, send]);

  const items: ExamItem[] = session?.questions ?? [];
  const deadline = session ? Date.parse(session.deadline_at ?? "") - offsetMs : 0;
  const current = items[index];

  return {
    ready: Boolean(session),
    error,
    session,
    items,
    index,
    current,
    picks,
    saves,
    ending,
    remainingMs: Math.max(0, deadline - now),
    choose: (value: AnswerValue) => current && change(current.question.question_id, { response: value }),
    clear: () => current && change(current.question.question_id, { response: null }),
    toggleFlag: () => {
      if (!current) return;
      const id = current.question.question_id;
      change(id, { flagged: !(picks[id]?.flagged ?? false) });
    },
    goTo: (to: number) => {
      if (to < 0 || to >= items.length || !current) return;
      // Leaving a question: record its time on screen.
      void send(current.question.question_id);
      live.current.index = to;
      writePlace(sessionId, to);
      setIndex(to);
    },
    retry: (questionId: string) => void send(questionId),
    finish,
  };
}
