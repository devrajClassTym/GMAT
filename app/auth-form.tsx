"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { api, ApiError } from "../lib/api";
import { authDestination } from "../lib/auth-redirect";
import { GoogleSignIn } from "./google-sign-in";
import { ThemeToggle } from "./theme-toggle";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const register = mode === "register";
  const router = useRouter();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [emailTaken, setEmailTaken] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    if (register && password !== fields.get("confirmPassword")) {
      setError("Passwords do not match.");
      return;
    }
    setError("");
    setEmailTaken(false);
    submitting.current = true;
    setPending(true);
    try {
      // The server answers with a secure sign-in cookie; no token is kept in the page.
      // A diagnostic taken in this browser is claimed by the server at the same time (rule 11).
      const result = await api<{ diagnostic?: { status?: string } }>(`/auth/${register ? "signup" : "login"}`, {
        body: register ? { name, email, password } : { email, password },
      });
      const destination = authDestination(new URLSearchParams(window.location.search).get("next"));
      const expired = result?.diagnostic?.status === "expired" && destination.startsWith("/diagnostic/results");
      window.location.replace(expired ? "/diagnostic/results?expired=1" : destination);
    } catch (error) {
      if (error instanceof ApiError && error.code === "email_taken") {
        setEmailTaken(true);
        setError("An account with this email already exists. Sign in instead; your diagnostic is still saved.");
        return;
      }
      const message = error instanceof Error ? error.message : "Unable to log in. Please try again.";
      setError(message);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  async function submitGoogleCredential(credential: string) {
    if (submitting.current) return;
    setError("");
    submitting.current = true;
    setPending(true);

    try {
      // Backend placeholder: implement POST /auth/google and return { token }.
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      const result = await response.json();
      if (!response.ok || result.success === false || typeof result.token !== "string") {
        throw new Error(result.message || "Unable to sign in with Google. Please try again.");
      }

      localStorage.setItem(AUTH_TOKEN, result.token);
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.replace(authDestination(next));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to sign in with Google.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div className="min-h-dvh pt-7 px-6 pb-15 bg-[radial-gradient(ellipse_at_top_right,_var(--wash),_transparent_60%)] max-[480px]:pt-5 max-[480px]:px-4 max-[480px]:pb-10">
      <header className="max-w-290 m-auto flex items-center justify-between">
        <Link
          href="/"
          className="text-[24px] font-extrabold tracking-[-1px] [&_span]:text-accent"
        >
          GMAT<span>prep</span>
        </Link>
        <ThemeToggle />
      </header>
      <main className="max-w-115 mt-15 mx-auto mb-0 p-9 border border-line rounded-[24px] bg-surface shadow-[0_20px_60px_var(--shadow)] [&_h1]:text-[clamp(28px,_5vw,_36px)] [&_h1]:leading-[1.2] [&_h1]:tracking-[-1.2px] [&_h1]:my-4 [&_h1]:mx-0 max-[480px]:mt-9 max-[480px]:p-6">
        <p className="text-accent text-[11px] font-extrabold tracking-[2px]">
          YOUR NEXT CHAPTER
        </p>
        <h1>{register ? "Start your journey." : "Welcome back."}</h1>
        <p className="text-muted text-[14px] leading-[1.6]">
          {register
            ? "Create your account and take the next step toward your GMAT goal."
            : "Log in to continue your GMAT preparation."}
        </p>
        <form
          onSubmit={submit}
          className="mt-7 [&_fieldset]:border-0 [&_fieldset]:p-0 [&_fieldset]:m-0 [&_fieldset]:grid [&_fieldset]:gap-4.5 [&_fieldset]:min-w-0 [&_label]:grid [&_label]:gap-2 [&_label]:text-[13px] [&_label]:font-semibold [&_input]:w-full [&_input]:min-w-0 [&_input]:border [&_input]:border-line [&_input]:rounded-[10px] [&_input]:p-[13px] [&_input]:bg-background [&_input]:text-foreground [&_input]:text-[16px] [&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-accent [&_input:focus-visible]:outline-offset-2 [&_fieldset:disabled]:opacity-65"
          aria-busy={pending}
        >
          <fieldset disabled={pending}>
            {register && (
              <label>
                Full name
                <input
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={120}
                  placeholder="Your name"
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <div className="relative [&_input]:pr-16.5 [&_button]:absolute [&_button]:right-3 [&_button]:top-[50%] [&_button]:-translate-y-1/2 [&_button]:bg-transparent [&_button]:border-0 [&_button]:text-foreground [&_button]:cursor-pointer [&_button]:text-[12px]">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={register ? "new-password" : "current-password"}
                  required
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>
            {register && (
              <label>
                Confirm password
                <input
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                />
              </label>
            )}
            <button
              className="p-3.5 border-0 rounded-[10px] bg-accent text-button-text font-bold cursor-pointer mt-1.5"
              type="submit"
            >
              {pending
                ? "Please wait…"
                : register
                  ? "Create account"
                  : "Log in"}
            </button>
          </fieldset>
          {error && (
            <p className="text-danger text-[14px]" role="alert">
              {error}
            </p>
          )}
          {emailTaken && (
            <Link
              className="inline-block mt-1 text-accent text-[14px] font-semibold"
              href={`/login?${new URLSearchParams({ next: authDestination(new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("next")) })}`}
            >
              Sign in instead
            </Link>
          )}
        </form>
        <div className="my-6 flex items-center gap-3 text-muted text-[12px] uppercase tracking-[1px]">
          <span className="h-px flex-1 bg-line" />
          <span>or</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <GoogleSignIn
          disabled={pending}
          onCredential={submitGoogleCredential}
          onError={setError}
        />
        <p className="text-muted text-[14px] leading-[1.6] mt-6 [&_a]:text-accent [&_a]:font-semibold">
          {register ? "Already have an account?" : "New to GMATprep?"}{" "}
          <Link
            href={register ? "/login" : "/register"}
            onClick={(event) => {
              event.preventDefault();
              const next = authDestination(
                new URLSearchParams(window.location.search).get("next"),
              );
              router.push(
                `${register ? "/login" : "/register"}?${new URLSearchParams({ next })}`,
              );
            }}
          >
            {register ? "Log in" : "Create an account"}
          </Link>
        </p>
        <Link
          className="text-muted text-[14px] leading-[1.6] inline-block mt-2"
          href="/"
        >
          ← Back to home
        </Link>
      </main>
    </div>
  );
}
