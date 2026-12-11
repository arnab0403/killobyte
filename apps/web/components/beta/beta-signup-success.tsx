import { CircleCheck } from "lucide-react";
import { AnimatedLink } from "@/components/motion/animated-action";

type BetaSignupSuccessProps = {
  firstName: string;
  email: string;
  wasAlreadyVerified: boolean;
};

// Tells a new applicant their email is verified, or tells someone who applied before that we already have their request.
export function BetaSignupSuccess({ firstName, email, wasAlreadyVerified }: BetaSignupSuccessProps) {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--accent)_12%,white)]">
        <CircleCheck aria-hidden="true" className="size-7 ui-accent-ink" />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl leading-8">{wasAlreadyVerified ? `You have already applied, ${firstName}.` : `You are on the list, ${firstName}.`}</h2>
        {wasAlreadyVerified ? (
          <p className="text-[15px] leading-6">
            We already have your request for the Killobyte beta, so there is nothing more to do. We will get back to you soon.
          </p>
        ) : (
          <p className="text-[15px] leading-6">
            We emailed a confirmation to <strong className="break-all text-foreground">{email}</strong>. You will get access within 2 to 24 hours,
            and we will email you the login details and how to get started.
          </p>
        )}
      </div>

      <div>
        <AnimatedLink href="/" variant="secondary">Back to home</AnimatedLink>
      </div>
    </div>
  );
}
