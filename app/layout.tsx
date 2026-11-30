import { Suspense, type ReactNode } from "react";
import { getAuthUser } from "../lib/auth";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthSessionProvider } from "./auth-session";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GMAT Prep | A smarter starting point",
  description:
    "Find your GMAT starting point with a free 15-question diagnostic. No signup to begin; an account is required to view results.",
};

async function Session({ children }: { children: ReactNode }) {
  // Public pages remain usable during an API outage. Private pages check again.
  const user = await getAuthUser().catch(() => null);
  return <AuthSessionProvider user={user}>{children}</AuthSessionProvider>;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('stride-theme');document.documentElement.dataset.theme=t==='light'||t==='dark'?t:'light'}catch{}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense
          fallback={
            <p className="p-6 text-center text-muted" role="status">
              Loading…
            </p>
          }
        >
          <Session>{children}</Session>
        </Suspense>
      </body>
    </html>
  );
}
