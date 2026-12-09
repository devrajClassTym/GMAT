"use client";

/**
 * AI Mentor conversations, one per question, kept on the server (Phase 4).
 * The server decides whether the mentor is open for a question (rule 4); the
 * browser only shows what it says. Nothing here ever sees the answer.
 */
import { useCallback, useRef, useState } from "react";
import { api, ApiError } from "../../../lib/api";

export type MentorMessage = {
  id: string;
  role: "student" | "mentor";
  text: string;
  fallback?: boolean;
  reported?: boolean;
};

export type MentorChat = {
  open: boolean;
  draft: string;
  pending: boolean;
  loaded: boolean;
  /** The server says the mentor can answer on this question right now. */
  available: boolean;
  /** Why it is closed, in the server's words (e.g. after submitting). */
  closedText: string | null;
  /** Messages left for this question. */
  remaining: number | null;
  /** A problem with the last send, shown under the conversation. */
  notice: string | null;
  messages: MentorMessage[];
};

type ServerMessage = { id: string; role: "student" | "mentor"; text: string; fallback?: boolean; reported?: boolean };
type ThreadResponse = { available: boolean; reason_text?: string; remaining: number; messages: ServerMessage[] };
type SendResponse = { student: ServerMessage; mentor: ServerMessage; remaining: number };

export const emptyChat: MentorChat = {
  open: false,
  draft: "",
  pending: false,
  loaded: false,
  available: true,
  closedText: null,
  remaining: null,
  notice: null,
  messages: [],
};

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `m-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

const path = (sessionId: string, questionId: string) =>
  `/sessions/${sessionId}/questions/${encodeURIComponent(questionId)}/mentor`;

// Owned by the practice round: each question keeps its own conversation.
export function useMentorChats(sessionId: string | null) {
  const [chats, setChats] = useState<Record<string, MentorChat>>({});
  const inFlight = useRef(new Set<string>());

  const updateChat = useCallback((questionId: string, update: (chat: MentorChat) => MentorChat) => {
    setChats(previous => ({
      ...previous,
      [questionId]: update(previous[questionId] ?? emptyChat),
    }));
  }, []);

  /** Loads the saved conversation (after a refresh, or when the panel first opens). */
  const load = useCallback(async (questionId: string) => {
    if (!sessionId) return;
    try {
      const thread = await api<ThreadResponse>(path(sessionId, questionId));
      updateChat(questionId, chat => ({
        ...chat,
        loaded: true,
        available: thread.available,
        closedText: thread.reason_text ?? null,
        remaining: thread.remaining,
        messages: thread.messages.map(m => ({ id: m.id, role: m.role, text: m.text, fallback: m.fallback, reported: m.reported })),
      }));
    } catch (error) {
      updateChat(questionId, chat => ({
        ...chat,
        loaded: true,
        available: false,
        closedText: error instanceof ApiError ? error.message : "The mentor could not be loaded. Check your connection and try again.",
      }));
    }
  }, [sessionId, updateChat]);

  const toggle = useCallback((questionId: string) => {
    let shouldLoad = false;
    setChats(previous => {
      const chat = previous[questionId] ?? emptyChat;
      shouldLoad = !chat.open && !chat.loaded;
      return { ...previous, [questionId]: { ...chat, open: !chat.open } };
    });
    // Read after the state update has been queued.
    queueMicrotask(() => { if (shouldLoad) void load(questionId); });
  }, [load]);

  async function send(questionId: string, text: string) {
    const message = text.trim();
    if (!sessionId || !message || inFlight.current.has(questionId)) return;
    inFlight.current.add(questionId);
    const clientMessageId = newId();
    const tempId = `pending-${clientMessageId}`;
    updateChat(questionId, chat => ({
      ...chat,
      draft: "",
      pending: true,
      notice: null,
      messages: [...chat.messages, { id: tempId, role: "student", text: message }],
    }));
    // The same client id on a retry returns the saved reply instead of asking again (rule 8).
    const attempt = () => api<SendResponse>(path(sessionId, questionId), { body: { message, client_message_id: clientMessageId } });
    try {
      let result: SendResponse;
      try {
        result = await attempt();
      } catch (error) {
        if (error instanceof ApiError) throw error;
        result = await attempt(); // one retry after a dropped connection
      }
      updateChat(questionId, chat => ({
        ...chat,
        pending: false,
        remaining: result.remaining,
        messages: [
          ...chat.messages.filter(m => m.id !== tempId),
          { id: result.student.id, role: "student", text: result.student.text },
          { id: result.mentor.id, role: "mentor", text: result.mentor.text, fallback: result.mentor.fallback },
        ],
      }));
    } catch (error) {
      const closed = error instanceof ApiError && error.code === "mentor_unavailable" && error.status === 409;
      const remaining = error instanceof ApiError && typeof error.data?.remaining === "number" ? error.data.remaining : undefined;
      updateChat(questionId, chat => ({
        ...chat,
        pending: false,
        // Give the message back so nothing the student typed is lost.
        draft: chat.draft || message,
        messages: chat.messages.filter(m => m.id !== tempId),
        notice: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        ...(closed ? { available: false, closedText: (error as ApiError).message } : {}),
        ...(remaining !== undefined ? { remaining } : {}),
      }));
    } finally {
      inFlight.current.delete(questionId);
    }
  }

  async function report(questionId: string, messageId: string) {
    if (!sessionId) return;
    try {
      await api(`/sessions/${sessionId}/mentor/messages/${messageId}/report`, { body: {} });
      updateChat(questionId, chat => ({
        ...chat,
        messages: chat.messages.map(m => (m.id === messageId ? { ...m, reported: true } : m)),
      }));
    } catch {
      updateChat(questionId, chat => ({ ...chat, notice: "The report could not be sent. Please try again." }));
    }
  }

  return { chats, updateChat, toggle, send, report, load };
}
