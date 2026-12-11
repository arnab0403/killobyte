"use client";

import { useState } from "react";
import type { BetaCodeRequestResult } from "@/lib/api/beta-request";
import { EMPTY_BETA_APPLICATION, type BetaApplication } from "./beta-application";
import { BetaCodeStep } from "./beta-code-step";
import { BetaDetailsStep } from "./beta-details-step";
import { BetaSignupSuccess } from "./beta-signup-success";

type SignupStep = "details" | "code" | "verified";

// Walks a visitor through the beta request: enter details, confirm the emailed code, then see the confirmation.
export function BetaSignupForm() {
  const [application, setApplication] = useState<BetaApplication>(EMPTY_BETA_APPLICATION);
  const [step, setStep] = useState<SignupStep>("details");
  const [initialResendSeconds, setInitialResendSeconds] = useState(60);
  const [wasAlreadyVerified, setWasAlreadyVerified] = useState(false);

  // Shows the final screen, worded differently when this email had already applied before.
  function finishSignup(hadAlreadyApplied: boolean) {
    setWasAlreadyVerified(hadAlreadyApplied);
    setStep("verified");
  }

  // Moves to the code step, or straight to the end when this email already applied earlier.
  function handleCodeRequested(result: BetaCodeRequestResult) {
    if (result.status === "already-verified") {
      finishSignup(true);
      return;
    }
    setInitialResendSeconds(result.resendAvailableInSeconds);
    setStep("code");
  }

  if (step === "verified") {
    return (
      <BetaSignupSuccess
        firstName={application.fullName.trim().split(/\s+/)[0] ?? ""}
        email={application.email.trim()}
        wasAlreadyVerified={wasAlreadyVerified}
      />
    );
  }

  if (step === "code") {
    return (
      <BetaCodeStep
        application={application}
        initialResendSeconds={initialResendSeconds}
        onVerified={finishSignup}
        onEditDetails={() => setStep("details")}
      />
    );
  }

  return <BetaDetailsStep application={application} onApplicationChange={setApplication} onCodeRequested={handleCodeRequested} />;
}
