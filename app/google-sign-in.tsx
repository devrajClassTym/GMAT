"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type GoogleCredentialResponse = {
  credential: string;
};

type GoogleAccountsId = {
  initialize: (options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme: "outline";
      size: "large";
      width: number;
      text: "continue_with";
      shape: "rectangular";
    },
  ) => void;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

export function GoogleSignIn({
  disabled,
  onCredential,
  onError,
}: {
  disabled?: boolean;
  onCredential: (credential: string) => void;
  onError: (message: string) => void;
}) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!scriptLoaded || !clientId || !buttonRef.current || !window.google?.accounts?.id) {
      return;
    }

    const googleId = window.google.accounts.id;
    googleId.initialize({
      client_id: clientId,
      callback: ({ credential }) => onCredential(credential),
    });
    buttonRef.current.replaceChildren();
    googleId.renderButton(buttonRef.current, {
      theme: "outline",
      size: "large",
      width: Math.min(buttonRef.current.clientWidth || 360, 360),
      text: "continue_with",
      shape: "rectangular",
    });
  }, [clientId, onCredential, onError, scriptLoaded]);

  if (!clientId) {
    return (
      <button
        type="button"
        className="w-full p-3 border border-line rounded-[10px] bg-background text-foreground font-semibold cursor-pointer"
        disabled={disabled}
      >
        Continue with Google
      </button>
    );
  }

  return (
    <>
      <Script
        id="google-identity-services"
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
        onError={() => onError("Unable to load Google sign-in. Please try again.")}
      />
      <div
        ref={buttonRef}
        className={`min-h-10 flex justify-center ${disabled ? "pointer-events-none opacity-60" : ""}`}
        aria-busy={disabled}
      />
    </>
  );
}
