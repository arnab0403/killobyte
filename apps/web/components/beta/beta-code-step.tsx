"use client";

import { useState } from "react";
import { MailCheck, PenLine } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BetaRequestError, requestBetaCode, verifyBetaCode } from "@/lib/api/beta-request";
import { BETA_CODE_LENGTH, normalizeBetaCode, toBetaRequestPayload, type BetaApplication } from "./beta-application";
import { useResendCountdown } from "./use-resend-countdown";

type BetaCodeStepProps = {
  application: BetaApplication;
  initialResendSeconds: number;
  /** Called with true when the server reports this email had already applied. */
  onVerified: (hadAlreadyApplied: boolean) => void;
  onEditDetails: () => void;
};

// Asks for the code that was emailed, completes the request when it is right, and lets the visitor ask for a new one.
export function BetaCodeStep({ application, initialResendSeconds, onVerified, onEditDetails }: BetaCodeStepProps) {
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const { secondsLeft, restartCountdown } = useResendCountdown(initialResendSeconds);
  const email = application.email.trim();

  // Stores only the digits typed or pasted, and clears the old error so feedback follows what the visitor does.
  function updateCode(rawValue: string) {
    setCode(normalizeBetaCode(rawValue));
    setCodeError(null);
  }

  // Sends the code to the API and moves on when it is correct.
  async function submitCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.length !== BETA_CODE_LENGTH) {
      setCodeError(`Enter the ${BETA_CODE_LENGTH}-digit code from your email.`);
      return;
    }

    setIsVerifying(true);
    setNotice(null);
    try {
      const result = await verifyBetaCode(email, code);
      onVerified(result.status === "already-verified");
    } catch (error) {
      setCodeError(error instanceof Error ? error.message : "Something went wrong. Try again in a moment.");
      setCode("");
    } finally {
      setIsVerifying(false);
    }
  }

  // Emails a fresh code and restarts the wait before another can be requested.
  async function resendCode() {
    setIsResending(true);
    setCodeError(null);
    setNotice(null);
    try {
      const result = await requestBetaCode(toBetaRequestPayload(application));
      if (result.status === "already-verified") {
        onVerified(true);
        return;
      }
      restartCountdown(result.resendAvailableInSeconds);
      setCode("");
      setNotice("A new code is on its way. Older codes no longer work.");
    } catch (error) {
      if (error instanceof BetaRequestError && error.retryAfterSeconds !== null) restartCountdown(error.retryAfterSeconds);
      setCodeError(error instanceof Error ? error.message : "Something went wrong. Try again in a moment.");
    } finally {
      setIsResending(false);
    }
  }

  return (
    <form noValidate onSubmit={submitCode} className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--accent)_12%,white)]">
          <MailCheck aria-hidden="true" className="size-7 ui-accent-ink" />
        </span>
        <h2 className="text-2xl leading-8">Check your email</h2>
        <p className="text-[15px] leading-6">
          We sent a {BETA_CODE_LENGTH}-digit code to <strong className="break-all text-foreground">{email}</strong>. It expires in 10 minutes.
        </p>
      </div>

      <Field data-invalid={Boolean(codeError)}>
        <FieldLabel htmlFor="beta-code">Verification code</FieldLabel>
        <Input
          id="beta-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          placeholder="123456"
          maxLength={BETA_CODE_LENGTH + 4}
          value={code}
          onChange={(event) => updateCode(event.target.value)}
          aria-invalid={Boolean(codeError)}
          className="h-12 rounded-xl bg-background px-3.5 text-center font-mono text-2xl tracking-[0.4em] md:text-2xl"
        />
        {codeError ? <FieldError role="alert">{codeError}</FieldError> : <FieldDescription>Check your spam folder if it does not arrive within a minute.</FieldDescription>}
        {notice && <p role="status" className="text-sm font-medium ui-accent-ink">{notice}</p>}
      </Field>

      <div className="flex flex-col gap-3">
        <AnimatedButton type="submit" disabled={isVerifying} className="min-h-12 w-full text-base">
          {isVerifying ? "Checking..." : "Verify and finish"}
        </AnimatedButton>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <AnimatedButton variant="plain" disabled={secondsLeft > 0 || isResending} onClick={() => void resendCode()}>
            {isResending ? "Sending..." : secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}
          </AnimatedButton>
          <AnimatedButton variant="plain" onClick={onEditDetails}>
            <PenLine aria-hidden="true" className="size-4" />
            Change email or details
          </AnimatedButton>
        </div>
      </div>
    </form>
  );
}
