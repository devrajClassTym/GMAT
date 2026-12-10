import type { Metadata } from "next";
import { RequireAuth } from "../require-auth";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "About your goal | GMAT Prep" };

export default function OnboardingPage() {
  return (
    <RequireAuth next="/onboarding">
      <OnboardingForm />
    </RequireAuth>
  );
}
