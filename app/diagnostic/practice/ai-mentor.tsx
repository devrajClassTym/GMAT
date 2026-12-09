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
  onReport,
}: {
  open: boolean;
  topic: string;
  question: string;
  timed: boolean;
  onClose: () => void;
  chat: MentorChat;
  onDraftChange: (draft: string) => void;
  onSend: (message: string) => void;
  onReport: (messageId: string) => void;
}) {
  const { messages, draft, pending, loaded, available, closedText, remaining, notice } = chat;
  const input = useRef<HTMLTextAreaElement>(null);
  const conversation = useRef<HTMLDivElement>(null);
  const canSend = loaded && available && !pending && remaining !== 0;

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
  }, [messages, pending, open, notice]);

  function send(text: string) {
    if (!canSend) return;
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
          <p className="mt-1 text-xs text-muted">Hints and questions, never the answer</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close AI mentor" className="grid size-10 place-items-center rounded-lg border border-line text-xl hover:bg-background">×</button>
      </header>
      <div className="border-b border-line bg-background px-5 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-accent">Current question · {topic}</p>
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed" title={question}>{question}</p>
      </div>
      <div ref={conversation} role="log" aria-label="Mentor conversation" aria-live="polite" aria-relevant="additions text" className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
        <div className="mr-5">
          <p className="mb-1.5 text-[10px] font-semibold text-muted">AI mentor</p>
          <p className="whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm border border-line bg-background px-4 py-3 text-sm leading-relaxed">{data.greeting}</p>
        </div>
        {!loaded && open && <p className="text-xs text-muted">Loading your conversation…</p>}
        {messages.map(message => (
          <div key={message.id} className={message.role === "student" ? "ml-7" : "mr-5"}>
            <p className="mb-1.5 text-[10px] font-semibold text-muted">{message.role === "student" ? "You" : "AI mentor"}</p>
            <p className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === "student" ? "rounded-tr-sm bg-accent text-button-text" : "rounded-tl-sm border border-line bg-background"}`}>{message.text}</p>
            {message.role === "mentor" && (
              <div className="mt-1 flex justify-end">
                {message.reported ? (
                  <span className="text-[10px] text-muted" role="status">Thanks, we’ll review this reply.</span>
                ) : (
                  <button type="button" onClick={() => onReport(message.id)} className="rounded px-1.5 py-0.5 text-[10px] text-muted underline-offset-2 hover:text-foreground hover:underline">
                    Report a problem
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {pending && <p className="text-xs text-muted">AI mentor is thinking…</p>}
        {notice && <p role="alert" className="rounded-lg border border-danger/40 px-3 py-2 text-xs text-danger">{notice}</p>}
      </div>
      {available ? (
        <form onSubmit={submit} className="border-t border-line p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
          <button type="button" disabled={!canSend} onClick={() => send(data.prompt)} className="mb-3 rounded-full border border-line px-3 py-2 text-xs font-medium text-accent hover:bg-background disabled:opacity-50">✦ {data.prompt}</button>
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
              maxLength={1000}
              placeholder="Ask about this question…"
              className="max-h-36 min-w-0 flex-1 resize-none bg-transparent p-2 text-sm outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0"
            />
            <button type="submit" disabled={!canSend || !draft.trim()} className="rounded-lg bg-accent px-3 py-2.5 text-xs font-semibold text-button-text disabled:opacity-50">Send</button>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-muted">
            {remaining !== null && remaining <= 3 ? `${remaining} ${remaining === 1 ? "message" : "messages"} left for this question. ` : ""}
            {timed ? "Your practice timer keeps running. " : ""}Enter to send · Shift+Enter for a new line.
          </p>
        </form>
      ) : (
        <p role="status" className="border-t border-line p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-xs leading-relaxed text-muted">
          {closedText ?? "The AI mentor is not available for this question."}
        </p>
      )}
    </aside>
  );
}
