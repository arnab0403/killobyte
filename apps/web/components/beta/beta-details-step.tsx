"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { ArrowRight } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { requestBetaCode, type BetaCodeRequestResult } from "@/lib/api/beta-request";
import {
  normalizeGithubUsername,
  toBetaRequestPayload,
  validateBetaApplication,
  type BetaApplication,
  type BetaApplicationErrors,
} from "./beta-application";

const INPUT_CLASSES = "h-11 rounded-xl bg-background px-3.5 text-[15px] md:text-[15px]";

type TextFieldName = keyof BetaApplicationErrors;

type BetaDetailsStepProps = {
  application: BetaApplication;
  onApplicationChange: Dispatch<SetStateAction<BetaApplication>>;
  onCodeRequested: (result: BetaCodeRequestResult) => void;
};

// Collects name, email, GitHub and contributor interest, then asks the API to email a verification code.
export function BetaDetailsStep({ application, onApplicationChange, onCodeRequested }: BetaDetailsStepProps) {
  const [errors, setErrors] = useState<BetaApplicationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Stores a typed value and clears that field's error so feedback disappears as soon as it is fixed.
  function updateTextField(fieldName: TextFieldName, value: string) {
    onApplicationChange((current) => ({ ...current, [fieldName]: value }));
    setErrors((current) => ({ ...current, [fieldName]: undefined }));
  }

  // Turns a pasted profile link or @handle into the bare username so it reads correctly beside the github.com/ prefix.
  function tidyGithubUsername() {
    onApplicationChange((current) => ({ ...current, githubUsername: normalizeGithubUsername(current.githubUsername) }));
  }

  // Asks the API to email the code, and shows why it could not when the request fails.
  async function sendCode() {
    setIsSending(true);
    setSubmitError(null);
    try {
      onCodeRequested(await requestBetaCode(toBetaRequestPayload(application)));
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong. Try again in a moment.");
    } finally {
      setIsSending(false);
    }
  }

  // Validates every field, focuses the first problem, or sends the verification code.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateBetaApplication(application);
    setErrors(validationErrors);

    const firstInvalidField = Object.keys(validationErrors)[0];
    if (firstInvalidField) {
      document.getElementById(`beta-${firstInvalidField}`)?.focus();
      return;
    }

    void sendCode();
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <FieldGroup className="gap-5">
        <Field data-invalid={Boolean(errors.fullName)}>
          <FieldLabel htmlFor="beta-fullName">Full name</FieldLabel>
          <Input
            id="beta-fullName"
            name="fullName"
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={application.fullName}
            onChange={(event) => updateTextField("fullName", event.target.value)}
            aria-invalid={Boolean(errors.fullName)}
            className={INPUT_CLASSES}
          />
          {errors.fullName && <FieldError>{errors.fullName}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel htmlFor="beta-email">Email</FieldLabel>
          <Input
            id="beta-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={application.email}
            onChange={(event) => updateTextField("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            className={INPUT_CLASSES}
          />
          {errors.email ? <FieldError>{errors.email}</FieldError> : <FieldDescription>We will email a code to confirm this address.</FieldDescription>}
        </Field>

        <Field data-invalid={Boolean(errors.githubUsername)}>
          <FieldLabel htmlFor="beta-githubUsername">
            GitHub username <span className="font-normal text-secondary">(optional)</span>
          </FieldLabel>
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-[13px] text-muted-foreground">
              github.com/
            </span>
            <Input
              id="beta-githubUsername"
              name="githubUsername"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="your-username"
              value={application.githubUsername}
              onChange={(event) => updateTextField("githubUsername", event.target.value)}
              onBlur={tidyGithubUsername}
              aria-invalid={Boolean(errors.githubUsername)}
              className={`${INPUT_CLASSES} pl-26`}
            />
          </div>
          {errors.githubUsername ? <FieldError>{errors.githubUsername}</FieldError> : <FieldDescription>Pasting your profile link works too.</FieldDescription>}
        </Field>

        <FieldLabel htmlFor="beta-wantsToContribute" className="rounded-xl! bg-background has-data-checked:border-accent/40 has-data-checked:bg-accent/5">
          <Field orientation="horizontal">
            <Checkbox
              id="beta-wantsToContribute"
              name="wantsToContribute"
              checked={application.wantsToContribute}
              onCheckedChange={(checked) => onApplicationChange((current) => ({ ...current, wantsToContribute: checked === true }))}
              className="data-checked:border-accent data-checked:bg-accent"
            />
            <FieldContent>
              <span className="text-sm font-semibold text-foreground">I would also like to contribute</span>
              <FieldDescription>Code, design, testing, or ideas. We will reach out with ways to help.</FieldDescription>
            </FieldContent>
          </Field>
        </FieldLabel>
      </FieldGroup>

      <div className="flex flex-col gap-3">
        {submitError && <p role="alert" className="text-sm font-medium text-destructive">{submitError}</p>}
        <AnimatedButton type="submit" disabled={isSending} className="group min-h-12 w-full text-base">
          {isSending ? "Sending your code..." : "Join the beta"}
          {!isSending && <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />}
        </AnimatedButton>
        <p className="text-center text-xs leading-5 text-muted-foreground">
          We will email you a 6-digit code to confirm your address. Your request counts once you enter it.
        </p>
      </div>
    </form>
  );
}
