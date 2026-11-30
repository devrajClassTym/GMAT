"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import data from "./data/mentor.json";

export type MentorChat = {
  open: boolean;
  draft: string;
  pending: boolean;
  messages: { role: "user" | "assistant"; text: string }[];
};

const emptyChat: MentorChat = {
  open: false,
  draft: "",
  pending: false,
  messages: [{ role: "assistant", text: data.greeting }],
};

// Owned by the practice round: each question keeps its own conversation.
export function useMentorChats() {
  const [chats, setChats] = useState<Record<string, MentorChat>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pendingTimers = timers.current;
    return () => {
      pendingTimers.forEach(clearTimeout);
      pendingTimers.clear();
    };
  }, []);

  const updateChat = useCallback((questionId: string, update: (chat: MentorChat) => MentorChat) => {
    setChats((previous) => ({
      ...previous,
      [questionId]: update(previous[questionId] ?? emptyChat),
    }));
  }, []);

  function send(questionId: string, topic: string, text: string) {
    const message = text.trim();
    if (!message || timers.current.has(questionId)) return;
    updateChat(questionId, (chat) => ({
      ...chat,
      draft: "",
      pending: true,
      messages: [...chat.messages, { role: "user", text: message }],
    }));
    // An API request will use the round/session ID + questionId as its thread key.
    // Keep the captured questionId when storing its response, even after navigation.
    timers.current.set(questionId, setTimeout(() => {
      updateChat(questionId, (chat) => {
        const replies = chat.messages.filter((item) => item.role === "assistant").length - 1;
        const reply = message === data.prompt
          ? data.explanation.replace("{topic}", topic)
          : data.replies[replies % data.replies.length];
        return {
          ...chat,
          pending: false,
          messages: [...chat.messages, { role: "assistant", text: reply }],
        };
      });
      timers.current.delete(questionId);
    }, 650));
  }

  return { chats, emptyChat, updateChat, send };
}
