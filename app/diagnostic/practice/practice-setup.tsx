"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DiagnosticIcon } from "../ui";
import { api } from "../../../lib/api";
import type { PracticeOptions, Settings, Timing } from "./practice-engine";

/** Topics picked when the page opens: one topic, one section's topics, or all. */
function initialTopics(options: PracticeOptions, section: string | null, topic: string | null) {
  const all = options.topics.map((t) => t.id);
  if (topic && all.includes(topic)) return [topic];
  const inSection = options.topics.filter((t) => t.section === section).map((t) => t.id);
  return inSection.length ? inSection : all;
}

export function PracticeSetup({
  section,
  topic,
  skill,
  onStart,
}: {
  section: string | null;
  topic: string | null;
  /** "Practice this" from the Focus card: one skill and the rest of its section. */
  skill: string | null;
  onStart: (settings: Settings) => void;
}) {
  const [options, setOptions] = useState<PracticeOptions | null>(null);
  const [loadError, setLoadError] = useState("");
  const [picked, setPicked] = useState<string[] | null>(null);
  const [focusSkill, setFocusSkill] = useState(skill);
  useEffect(() => {
    let cancelled = false;
    api<PracticeOptions>("/practice/options")
      .then((o) => { if (!cancelled) setOptions(o); })
      .catch((e: Error) => { if (!cancelled) setLoadError(e.message); });
    return () => { cancelled = true; };
  }, []);
  const topics = options?.topics ?? [];
  const selected = picked ?? (options ? initialTopics(options, section, topic) : []);
  const setSelected = (change: (current: string[]) => string[]) => setPicked(change(selected));
  const sections = [...new Map(topics.map((t) => [t.section, t.section_name])).entries()];
  const focus = focusSkill
    ? topics.flatMap((t) => t.skills).find((s) => s.skill_id === focusSkill) ?? null
    : null;
  const [length, setLength] = useState<Settings["length"]>(20);
  const [timing, setTiming] = useState<Timing>("untimed");
  const [minutes, setMinutes] = useState(20);
  const [seconds, setSeconds] = useState(120);
  const settings: Settings = {
    topics: selected.length === topics.length ? null : selected,
    skill: focus ? focus.skill_id : null,
    length,
    timing,
    seconds: timing === "round" ? minutes * 60 : seconds,
  };
  const chosenTopics = topics.filter((t) => selected.includes(t.id));
  const unseen = focus ? focus.unseen : chosenTopics.reduce((n, t) => n + t.unseen, 0);
  const lowSkills = (focus ? [focus] : chosenTopics.flatMap((t) => t.skills)).filter((s) => s.running_low);
  const nothingNew = length === "unlimited" && unseen === 0;
  const count = focus ? 1 : selected.length;
  const validTime =
    timing === "untimed" ||
    (Number.isInteger(settings.seconds) &&
      settings.seconds >= (timing === "round" ? 60 : 10) &&
      settings.seconds <= (timing === "round" ? 10800 : 900));

  return (
    <div className="min-h-svh text-foreground bg-background [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50 [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-focus [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-4 [&_input:focus-visible]:outline-3 [&_input:focus-visible]:outline-focus [&_input:focus-visible]:outline-offset-4 [&&]:flex [&&]:flex-col [&&]:min-h-dvh [&&]:p-6 max-[600px]:[&&]:p-3">
      <main className="w-full max-w-220 m-auto">
        <form
          className="border border-line rounded-[14px] bg-surface shadow-[0_8px_35px_var(--shadow)] p-6 max-[700px]:p-4.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (options && count && validTime && !nothingNew) onStart(settings);
          }}
        >
          <div className="[&_h1]:text-[clamp(25px,_3vw,_34px)] [&_h1]:font-[550] [&_h1]:tracking-[-1px] [&_h1]:leading-[1.2] [&_h1]:mt-3 [&_h1]:mx-0 [&_h1]:mb-2.5 [&_p]:text-[13px] [&_p]:text-muted [&_p]:mt-0 [&_p]:mx-0 [&_p]:mb-7 [&_p]:leading-[1.7] [&&]:[&_h1]:text-[clamp(24px,_3vw,_29px)] [&&]:[&_h1]:my-2 [&&]:[&_h1]:mx-0 [&&]:[&_p]:mb-5.5">
            <span className="text-[9px] tracking-[1.8px] font-semibold text-accent">
              PRACTICE YOUR WAY
            </span>
            <h1>Build your practice round.</h1>
            <p>A few choices. Then you’re ready to go.</p>
          </div>
          {!options && (
            <p role={loadError ? "alert" : "status"} className="text-[12px] text-muted">
              {loadError || "Loading topics…"}
            </p>
          )}
          {options && focus && (
            <div className="border border-line rounded-[10px] p-4 bg-background">
              <p className="text-[13px] font-[650] m-0">Focused practice: {focus.name}</p>
              <p className="text-[11px] text-muted mt-1.5 mb-0 leading-[1.6]">
                Half the round is this skill; the rest comes from the skill that needs it next and the rest of its section.
              </p>
              <button type="button" className="mt-2.5 border-0 bg-transparent p-0 text-[11px] text-accent" onClick={() => setFocusSkill(null)}>
                Choose my own topics
              </button>
            </div>
          )}
          {options && !focus && (
          <fieldset className="border-0 p-0 m-0 min-w-0 [&_legend]:text-[13px] [&_legend]:font-[650] [&_legend]:mb-2.5 [&_p]:text-muted [&_p]:text-[11px] [&_p]:leading-[1.6] [&_p]:mt-2.5 [&_p]:mx-0 [&_p]:mb-0">
            <legend>Topics</legend>
            <div className="flex items-center gap-3.5 mt-0 mx-0 mb-4.5 flex-wrap [&_span]:text-muted [&_span]:text-[11px] [&_span]:mr-auto [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-accent [&_button]:py-1 [&_button]:px-0 [&_button]:text-[11px]">
              <span role="status">
                {selected.length} of {topics.length} topics selected
              </span>
              <button type="button" onClick={() => setPicked(topics.map((t) => t.id))}>
                Select all
              </button>
              <button type="button" onClick={() => setPicked([])}>
                Clear
              </button>
            </div>
            <div className="grid gap-4">
              {sections.map(([sectionId, sectionLabel]) => {
                const ids = topics.filter((t) => t.section === sectionId).map((t) => t.id);
                const whole = ids.every((id) => selected.includes(id));
                return (
                  <div key={sectionId}>
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-[11px] font-semibold text-muted m-0 mr-auto">{sectionLabel}</h3>
                      <button
                        type="button"
                        className="border-0 bg-transparent p-0 text-[11px] text-accent"
                        aria-label={`${whole ? "Clear" : "Select"} all of ${sectionLabel}`}
                        onClick={() =>
                          setSelected((current) =>
                            whole ? current.filter((id) => !ids.includes(id)) : [...new Set([...current, ...ids])],
                          )
                        }
                      >
                        {whole ? "Clear section" : "Whole section"}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-[7px]">
                      {topics.filter((t) => t.section === sectionId).map((t) => (
                        <label
                          key={t.id}
                          className="relative inline-flex items-center gap-1.5 py-[7px] px-2.5 border border-line rounded-[20px] text-[11px] text-muted cursor-pointer [&_input]:absolute [&_input]:w-px [&_input]:h-px [&_input]:opacity-0 has-[:checked]:text-accent has-[:checked]:border-[color-mix(in_srgb,_var(--accent)_40%,_var(--line))] has-[:checked]:bg-[color-mix(in_srgb,_var(--accent)_6%,_var(--surface))] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus has-[:focus-visible]:outline-offset-[3px] hover:border-accent"
                        >
                          <input
                            type="checkbox"
                            checked={selected.includes(t.id)}
                            onChange={(event) =>
                              setSelected((current) =>
                                event.target.checked ? [...current, t.id] : current.filter((value) => value !== t.id),
                              )
                            }
                          />
                          <span className="w-2.5 text-[11px]" aria-hidden="true">
                            {selected.includes(t.id) ? "✓" : "+"}
                          </span>
                          <span>{t.name}</span>
                          <span className="text-[10px] opacity-70">· {t.unseen} new</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </fieldset>
          )}
          {options && count > 0 && (nothingNew || (length !== "unlimited" && unseen < length) || lowSkills.length > 0) && (
            <p role="status" className="mt-4 mb-0 text-[11px] leading-[1.6] text-danger">
              {nothingNew
                ? "You have answered every question here. Choose 10 or 20 questions to revisit ones you answered before."
                : length !== "unlimited" && unseen < length
                  ? `Only ${unseen} new question${unseen === 1 ? "" : "s"} left in your choice. The round will reuse questions you answered before; those don’t count in your skill stats.`
                  : `Running low: ${lowSkills.map((s) => `${s.name} (${s.unseen} new left)`).join(", ")}.`}
            </p>
          )}
          {options && !options.has_history && (
            <p className="mt-4 mb-0 text-[11px] leading-[1.6] text-muted">
              New here? The <Link href="/diagnostic" className="text-accent">15-question diagnostic</Link> helps target your practice. Until then, rounds use a gentle mix of easy, medium and hard.
            </p>
          )}
          <div className="grid grid-cols-2 gap-7 py-5 px-0 mt-5.5 border-t border-t-line border-b border-b-line mb-5 max-[700px]:grid-cols-1 max-[700px]:gap-5">
            <fieldset className="border-0 p-0 m-0 min-w-0 [&_legend]:text-[13px] [&_legend]:font-[650] [&_legend]:mb-2.5 [&_p]:text-muted [&_p]:text-[11px] [&_p]:leading-[1.6] [&_p]:mt-2.5 [&_p]:mx-0 [&_p]:mb-0">
              <legend>Round length</legend>
              <div className="flex gap-1 p-1 rounded-[9px] bg-background border border-line">
                {([10, 20, "unlimited"] as const).map((value) => (
                  <label
                    className="[&_input]:absolute [&_input]:w-px [&_input]:h-px [&_input]:opacity-0 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus has-[:focus-visible]:outline-offset-[3px] relative flex flex-1 justify-center items-center py-2 px-[7px] border border-transparent rounded-[6px] text-[11px] whitespace-nowrap cursor-pointer text-muted has-[:checked]:border-line has-[:checked]:bg-surface has-[:checked]:text-foreground has-[:checked]:shadow-[0_1px_3px_var(--shadow)] has-[:checked]:font-semibold"
                    key={value}
                  >
                    <input
                      type="radio"
                      name="length"
                      aria-label={
                        value === "unlimited"
                          ? "Unlimited questions"
                          : `${value} questions`
                      }
                      checked={length === value}
                      onChange={() => setLength(value)}
                    />
                    <span>{value === "unlimited" ? "Unlimited" : value}</span>
                  </label>
                ))}
              </div>
              <p>
                {length === "unlimited"
                  ? "Until you stop or content runs out. No repeats."
                  : `Up to ${length} questions. New ones come first, matched to how you’re doing.`}
              </p>
            </fieldset>
            <fieldset className="border-0 p-0 m-0 min-w-0 [&_legend]:text-[13px] [&_legend]:font-[650] [&_legend]:mb-2.5 [&_p]:text-muted [&_p]:text-[11px] [&_p]:leading-[1.6] [&_p]:mt-2.5 [&_p]:mx-0 [&_p]:mb-0">
              <legend>Timing</legend>
              <div className="flex gap-1 p-1 rounded-[9px] bg-background border border-line">
                {(
                  [
                    { value: "untimed", title: "Untimed" },
                    { value: "round", title: "Whole round" },
                    { value: "question", title: "Per question" },
                  ] as const
                ).map((option) => (
                  <label
                    className="[&_input]:absolute [&_input]:w-px [&_input]:h-px [&_input]:opacity-0 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus has-[:focus-visible]:outline-offset-[3px] relative flex flex-1 justify-center items-center py-2 px-[7px] border border-transparent rounded-[6px] text-[11px] whitespace-nowrap cursor-pointer text-muted has-[:checked]:border-line has-[:checked]:bg-surface has-[:checked]:text-foreground has-[:checked]:shadow-[0_1px_3px_var(--shadow)] has-[:checked]:font-semibold"
                    key={option.value}
                  >
                    <input
                      type="radio"
                      name="timing"
                      checked={timing === option.value}
                      onChange={() => setTiming(option.value)}
                    />
                    <span>{option.title}</span>
                  </label>
                ))}
              </div>
              {timing === "round" && (
                <label className="flex items-center justify-between gap-2.5 mt-3 text-[11px] [&_input]:w-18 [&_input]:py-1.5 [&_input]:px-2 [&_input]:border [&_input]:border-line [&_input]:rounded-[6px] [&_input]:bg-background [&_input]:text-foreground">
                  Minutes for the complete round
                  <input
                    type="number"
                    min={1}
                    max={180}
                    step={1}
                    required
                    value={minutes || ""}
                    onChange={(event) => setMinutes(Number(event.target.value))}
                  />
                </label>
              )}
              {timing === "question" && (
                <label className="flex items-center justify-between gap-2.5 mt-3 text-[11px] [&_input]:w-18 [&_input]:py-1.5 [&_input]:px-2 [&_input]:border [&_input]:border-line [&_input]:rounded-[6px] [&_input]:bg-background [&_input]:text-foreground">
                  Seconds per question
                  <input
                    type="number"
                    min={10}
                    max={900}
                    step={1}
                    required
                    value={seconds || ""}
                    onChange={(event) => setSeconds(Number(event.target.value))}
                  />
                </label>
              )}
              <p>
                {timing === "question"
                  ? "Timeout locks the question and advances. Timer runs in the background."
                  : timing === "round"
                    ? "Timeout ends the round. Timer runs in the background."
                    : "No countdown. Response times are still recorded."}
              </p>
            </fieldset>
          </div>
          <div className="flex items-center justify-between gap-3.5 max-[700px]:flex-wrap">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-3 border border-line text-foreground bg-surface py-[11px] px-3.5 text-[11px]! rounded-[6px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed [&_svg]:w-[15px] [&_svg]:h-[15px] max-[600px]:py-2.5 max-[600px]:px-3 max-[600px]:gap-1.5"
            >
              ← Dashboard
            </Link>
            <button
              className="inline-flex items-center justify-center gap-[13px] bg-accent text-button-text border border-transparent py-3 px-[17px] rounded-[7px] text-[12px]! font-[550]! no-underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:w-4 [&_svg]:h-4 [&_svg]:shrink-0"
              disabled={!options || !count || !validTime || nothingNew}
            >
              Start Practice · {length === "unlimited" ? "Unlimited" : `${length} questions`}
              <DiagnosticIcon name="arrow" />
            </button>
          </div>
          <p className="text-center text-muted text-[10px] leading-[1.8] mt-[19px]">
            Questions come from the live question bank. You see new questions
            first; one you answered before only comes back when a skill runs out.
          </p>
        </form>
      </main>
    </div>
  );
}
