"use client";

import Link from "next/link";
import { lazy, Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "../../auth-session";
import { api, ApiError } from "../../../lib/api";
import type { ServerSession, SessionItem } from "../attempt";
import { readSessionId, requestRestart, saveSessionId } from "../attempt-storage";
import { DiagnosticHeader, DiagnosticIcon } from "../ui";
import { DiagnosticModal } from "../modal";
import { LockedResultsBackdrop } from "./locked-backdrop";

// The report loads only once the diagnostic belongs to the signed-in account.
const DiagnosisReportView = lazy(() => import("./diagnosis-report"));

type Finished = ServerSession & { questions: SessionItem[] };
const loadSession = (id: string) => api<Finished>(`/sessions/${id}`);
const isApi = (error: unknown, status: number) => error instanceof ApiError && error.status === status;

/**
 * Finds this student's diagnostic. The server decides what is shown: right and
 * wrong arrive only after sign-up or sign-in has claimed the diagnostic (rule 11).
 */
async function findDiagnostic(signedIn: boolean): Promise<Finished | "expired" | null> {
  let session: Finished | null = null;
  const id = readSessionId();
  if (id) {
    try {
      session = await loadSession(id);
    } catch (error) {
      if (isApi(error, 410)) return "expired";
      if (!isApi(error, 404)) throw error;
    }
  }
  if (session && signedIn && session.needs_account) {
    // Signed in some other way (another tab): claim this browser's diagnostic now.
    try {
      await api("/sessions/claim", { body: {} });
      session = await loadSession(session.id);
    } catch (error) {
      if (isApi(error, 410)) return "expired";
      throw error;
    }
  }
  if (!session && signedIn) {
    // A new device, or the answers were claimed on sign-up: the account knows its diagnostic.
    try {
      const latest = await api<ServerSession>("/sessions/diagnostic/latest");
      session = await loadSession(latest.id);
      saveSessionId(latest.id);
    } catch (error) {
      if (!isApi(error, 404)) throw error;
    }
  }
  return session;
}

export function ResultsScreen() {
  const { user, loading: authLoading } = useAuthSession();
  const router = useRouter();
  const [attempt, setAttempt] = useState<Finished | null>(null);
  const [expired, setExpired] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    findDiagnostic(Boolean(user))
      .then((found) => {
        if (cancelled) return;
        if (found === "expired" || (!found && new URLSearchParams(window.location.search).get("expired") === "1")) {
          saveSessionId(null);
          setExpired(true);
        } else if (!found) {
          saveSessionId(null);
          router.replace("/diagnostic");
        } else if (found.status === "active") router.replace("/diagnostic/test");
        else if (user && !found.needs_account) {
          // Sign-up comes before results; onboarding sits between them (PRD journey, FR-003).
          return api<{ completed: boolean }>("/user/onboarding").then((onboarding) => {
            if (cancelled) return;
            if (onboarding.completed) setAttempt(found);
            else router.replace(`/onboarding?${new URLSearchParams({ next: "/diagnostic/results" })}`);
          });
        } else setAttempt(found);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Could not load your results.");
      });
    return () => { cancelled = true; };
  }, [authLoading, user, router]);

  const startOver = () => {
    requestRestart();
    router.push("/diagnostic");
  };

  if (expired)
    return (
      <div className="min-h-svh text-foreground bg-background [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-focus [&_a:focus-visible]:outline-offset-4">
        <DiagnosticHeader label="DIAGNOSTIC EXPIRED" />
        <main className="max-w-130 mx-auto text-center py-25 px-6 [&_h1]:text-[26px] [&_h1]:font-medium [&_h1]:tracking-[-1px] [&_p]:text-muted [&_p]:text-[14px] [&_p]:leading-[1.7] [&_p]:my-4">
          <h1>This diagnostic has expired</h1>
          <p>
            Results that are not saved to an account are kept for 7 days, and this one is older.
            Take a new diagnostic: it is 15 questions and 30 minutes.
          </p>
          <Link
            className="inline-flex items-center justify-center gap-[13px] bg-accent text-button-text border border-transparent py-3 px-[17px] rounded-[7px] text-[12px]! font-[550]! no-underline [&_svg]:w-4 [&_svg]:h-4"
            href="/diagnostic"
          >
            Take a new diagnostic
            <DiagnosticIcon name="arrow" />
          </Link>
        </main>
      </div>
    );

  if (!attempt)
    return (
      <div className="min-h-svh text-foreground bg-background [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50 [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-focus [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-4 [&_input:focus-visible]:outline-3 [&_input:focus-visible]:outline-focus [&_input:focus-visible]:outline-offset-4">
        <DiagnosticHeader label="DIAGNOSTIC COMPLETE" />
        <main
          className="text-center text-muted py-25 px-6 text-[14px]"
          role="status"
        >
          {loadError || "Preparing your results…"}
        </main>
      </div>
    );
  if (user && !attempt.needs_account)
    return (
      <Suspense
        fallback={
          <div
            className="text-center text-muted py-25 px-6 text-[14px]"
            role="status"
          >
            Loading your results…
          </div>
        }
      >
        <DiagnosisReportView sessionId={attempt.id} name={user.name} />
      </Suspense>
    );

  return (
    <div className="min-h-svh text-foreground bg-background [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50 [&_a:focus-visible]:outline-3 [&_a:focus-visible]:outline-focus [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-3 [&_button:focus-visible]:outline-focus [&_button:focus-visible]:outline-offset-4 [&_input:focus-visible]:outline-3 [&_input:focus-visible]:outline-focus [&_input:focus-visible]:outline-offset-4">
      <DiagnosticHeader label="DIAGNOSTIC COMPLETE" />
      <LockedResultsBackdrop />
      <DiagnosticModal
        titleId="signin-title"
        descriptionId="signin-description"
      >
        <span className="grid place-items-center w-11 h-11 bg-[color-mix(in_srgb,_var(--accent)_10%,_var(--surface))] border border-line rounded-[12px] text-accent">
          <DiagnosticIcon name="lock" />
        </span>
        <span className="block text-[8px] text-accent tracking-[1.4px] mt-[19px] font-semibold">
          {attempt.deadline_at && attempt.completed_at && Date.parse(attempt.completed_at) >= Date.parse(attempt.deadline_at)
            ? "TIME’S UP · DIAGNOSTIC SAVED"
            : "DIAGNOSTIC COMPLETE"}
        </span>
        <h2 id="signin-title">
          Your next chapter
          <br />
          starts with clarity.
        </h2>
        <p id="signin-description">
          Your answers are saved.{" "}
          {mode === "signin" ? "Sign in" : "Create an account"} to view your
          strengths and see where to focus your prep.
        </p>
        <div
          className="grid grid-cols-2 gap-1 p-1 my-5.5 mx-0 bg-background border border-line rounded-[8px] [&_button]:bg-transparent [&_button]:text-muted [&_button]:border [&_button]:border-transparent [&_button]:rounded-[5px] [&_button]:py-[9px] [&_button]:px-2 [&_button]:text-[11px] [&_button]:cursor-pointer [&_button[aria-selected=true]]:text-foreground [&_button[aria-selected=true]]:bg-surface [&_button[aria-selected=true]]:border-line [&_button[aria-selected=true]]:shadow-[0_2px_6px_var(--shadow)]"
          role="tablist"
          aria-label="Account access"
        >
          <button
            id="signin-tab"
            role="tab"
            aria-selected={mode === "signin"}
            aria-controls="account-panel"
            tabIndex={mode === "signin" ? 0 : -1}
            onClick={() => setMode("signin")}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                setMode("signup");
                document.getElementById("signup-tab")?.focus();
              }
            }}
          >
            Sign in
          </button>
          <button
            id="signup-tab"
            role="tab"
            aria-selected={mode === "signup"}
            aria-controls="account-panel"
            tabIndex={mode === "signup" ? 0 : -1}
            onClick={() => setMode("signup")}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                setMode("signin");
                document.getElementById("signin-tab")?.focus();
              }
            }}
          >
            Create account
          </button>
        </div>
        <div
          id="account-panel"
          role="tabpanel"
          aria-labelledby={mode === "signin" ? "signin-tab" : "signup-tab"}
          className="grid gap-[15px] [&_label]:grid [&_label]:gap-2 [&_label]:text-[11px] [&_input]:w-full [&_input]:py-3 [&_input]:px-[13px] [&_input]:rounded-[7px] [&_input]:border [&_input]:border-line [&_input]:bg-background [&_input]:text-muted [&_input]:text-[12px] [&_button]:mt-[3px]"
        >
          <Link
            className="inline-flex items-center justify-center gap-[13px] bg-accent text-button-text border border-transparent py-3 px-[17px] rounded-[7px] text-[12px]! font-[550]! no-underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:w-4 [&_svg]:h-4 [&_svg]:shrink-0"
            href={`${mode === "signin" ? "/login" : "/register"}?next=/diagnostic/results`}
          >
            {mode === "signin"
              ? "Sign in to view results"
              : "Create account to view results"}
            <DiagnosticIcon name="arrow" />
          </Link>
        </div>
        <p className="text-[10px]! text-center mt-[17px] mx-0 mb-0">
          Your results are kept on our server for 7 days while you sign in or create an account.
        </p>
        <button
          type="button"
          className="block mt-4 mx-auto mb-0 py-2 px-3 border-0 rounded-[6px] bg-transparent text-accent text-[12px] cursor-pointer underline underline-offset-[4px] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4"
          onClick={startOver}
        >
          Not you? Start a new diagnostic
        </button>
        <Link
          href="/"
          className="block text-center text-muted text-[11px] mt-[19px]"
        >
          ← Back to home
        </Link>
      </DiagnosticModal>
    </div>
  );
}
