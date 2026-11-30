"use client";

import { useEffect, useRef, type FormEvent } from "react";
import data from "./data/mentor.json";

import type { MentorChat } from "./use-mentor-chats";

export function AiMentor({
  open,
  topic,
  question,
  timed,
  onClose,
  chat,
  onDraftChange,
  onSend,
}: {
  open: boolean;
  topic: string;
  question: string;
  timed: boolean;
  onClose: () => void;
  chat: MentorChat;
  onDraftChange: (draft: string) => void;
  onSend: (message: string) => void;
}) {
  const { messages, draft, pending } = chat;
  const input = useRef<HTMLTextAreaElement>(null);
  const conversation = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && conversation.current) {
      conversation.current.scrollTop = conversation.current.scrollHeight;
    }
  }, [messages, pending, open]);

  function send(text: string) {
    onSend(text);
    input.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(draft);
  }

  return (
    <aside
      id="ai-mentor-panel"
      aria-labelledby="ai-mentor-title"
      className={`${open ? "flex" : "hidden"} fixed inset-y-0 right-0 z-40 w-full flex-col border-l border-line bg-surface text-foreground shadow-[-12px_0_40px_var(--shadow)] sm:w-130 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-2`}
    >
      <header className="flex items-center justify-between gap-4 border-b border-line p-5">
        <div>
          <h2 id="ai-mentor-title" className="text-lg font-semibold">✦ AI mentor</h2>
          <p className="mt-1 text-xs text-muted">Your practice companion · Demo</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close AI mentor" className="grid size-10 place-items-center rounded-lg border border-line text-xl hover:bg-background">×</button>
      </header>
      <div className="border-b border-line bg-background px-5 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-accent">Current question · {topic}</p>
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed" title={question}>{question}</p>
      </div>
      <div ref={conversation} role="log" aria-label="Mentor conversation" aria-live="polite" aria-relevant="additions text" className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
        {messages.map((message, index) => (
          <div key={index} className={message.role === "user" ? "ml-7" : "mr-5"}>
            <p className="mb-1.5 text-[10px] font-semibold text-muted">{message.role === "user" ? "You" : "AI mentor"}</p>
            <p className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === "user" ? "rounded-tr-sm bg-accent text-button-text" : "rounded-tl-sm border border-line bg-background"}`}>{message.text}</p>
          </div>
        ))}
        {pending && <p className="text-xs text-muted">AI mentor is typing…</p>}
      </div>
      <form onSubmit={submit} className="border-t border-line p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
        <button type="button" disabled={pending} onClick={() => send(data.prompt)} className="mb-3 rounded-full border border-line px-3 py-2 text-xs font-medium text-accent hover:bg-background disabled:opacity-50">✦ {data.prompt}</button>
        <label htmlFor="mentor-message" className="sr-only">Message AI mentor</label>
        <div className="flex items-end gap-2 rounded-xl border border-line bg-background p-2 focus-within:border-accent">
          <textarea
            ref={input}
            id="mentor-message"
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                send(draft);
              }
            }}
            rows={2}
            maxLength={2000}
            placeholder="Ask about this question…"
            className="max-h-36 min-w-0 flex-1 resize-none bg-transparent p-2 text-sm outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0"
          />
          <button type="submit" disabled={pending || !draft.trim()} className="rounded-lg bg-accent px-3 py-2.5 text-xs font-semibold text-button-text disabled:opacity-50">Send</button>
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted">Sample replies for now. {timed ? "Your practice timer keeps running. " : ""}Enter to send · Shift+Enter for a new line.</p>
      </form>
    </aside>
  );
}
