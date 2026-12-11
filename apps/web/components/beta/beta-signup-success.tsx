import { MailCheck, PenLine } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import { LEGAL_DETAILS } from "@/components/legal/legal-details";

type BetaSignupSuccessProps = {
  firstName: string;
  onReopenEmail: () => void;
  onEditDetails: () => void;
};

// Confirms the pre-filled email is ready and explains that sending it completes the sign-up.
export function BetaSignupSuccess({ firstName, onReopenEmail, onEditDetails }: BetaSignupSuccessProps) {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--accent)_12%,white)]">
        <MailCheck aria-hidden="true" className="size-7 ui-accent-ink" />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl leading-8">One last step, {firstName}.</h2>
        <p className="text-[15px] leading-6">
          Your email app should have opened with your sign-up already written. Press <strong className="text-foreground">Send</strong> and you are on the list. We will reply from {LEGAL_DETAILS.contactEmail}.
        </p>
      </div>

      <div className="rounded-xl border bg-surface p-4 text-[13px] leading-5 text-secondary">
        Email app did not open? Send your name, email, and GitHub username to{" "}
        <a href={`mailto:${LEGAL_DETAILS.contactEmail}`} className="font-semibold ui-accent-ink hover:underline">
          {LEGAL_DETAILS.contactEmail}
        </a>
        .
      </div>

      <div className="flex flex-wrap gap-2">
        <AnimatedButton onClick={onReopenEmail}>
          <MailCheck aria-hidden="true" className="size-4" />
          Open email again
        </AnimatedButton>
        <AnimatedButton variant="secondary" onClick={onEditDetails}>
          <PenLine aria-hidden="true" className="size-4" />
          Edit details
        </AnimatedButton>
      </div>
    </div>
  );
}
