import { ArrowRight, GitPullRequest, MessageSquareText, Sparkles } from "lucide-react";
import { AnimatedLink } from "@/components/motion/animated-action";
import { RiseIn } from "@/components/motion/rise-in";
import { DARK_STAGE_DIVIDER_CLASSES, DARK_STAGE_SECTION_CLASSES, DarkStageBackdrop } from "./dark-stage";

const BETA_PERKS = [
  {
    icon: Sparkles,
    title: "Try features first",
    description: "Get new compression options and workflow improvements before they reach everyone.",
  },
  {
    icon: MessageSquareText,
    title: "A direct line to the team",
    description: "Tell us what feels slow, broken, or missing. Beta feedback decides what we build next.",
  },
  {
    icon: GitPullRequest,
    title: "Help build it",
    description: "Prefer to contribute? Share your GitHub and we will point you to work you can pick up.",
  },
];

const LIGHT_CARD_GRADIENT_CLASSES =
  "bg-[linear-gradient(135deg,var(--background)_0%,var(--surface)_55%,color-mix(in_srgb,var(--accent)_16%,var(--background))_100%)]";

// Small pulsing status badge that marks the beta as open for sign-ups.
function BetaStatusBadge() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--accent)_12%,white)] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ui-accent-ink">
      <span className="relative flex size-2">
        <span aria-hidden="true" className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      Beta · Now open
    </span>
  );
}

// Shows one benefit of joining the beta as a frosted white card on the light panel.
function BetaPerkItem({ perk }: { perk: (typeof BETA_PERKS)[number] }) {
  const Icon = perk.icon;

  return (
    <li className="flex gap-4 rounded-xl border border-white bg-background/75 p-4 shadow-[0_4px_16px_rgba(17,17,17,0.05)] backdrop-blur-sm transition-shadow hover:shadow-[0_8px_24px_rgba(17,17,17,0.08)] motion-reduce:transition-none sm:p-5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--accent)_12%,white)]">
        <Icon aria-hidden="true" className="size-5 ui-accent-ink" />
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="text-base">{perk.title}</h3>
        <p className="text-sm leading-6">{perk.description}</p>
      </div>
    </li>
  );
}

// Closes the dark home page with a bright card inviting visitors to join the beta, as users or as contributors.
export function BetaInviteSection() {
  return (
    <section id="beta" className={`scroll-mt-20 ${DARK_STAGE_SECTION_CLASSES} ${DARK_STAGE_DIVIDER_CLASSES}`}>
      <DarkStageBackdrop glow="bottomCenter" />
      <RiseIn
        revealOnScroll
        className={`relative mx-auto max-w-6xl overflow-hidden rounded-2xl border border-white/80 px-6 py-10 shadow-[0_24px_80px_color-mix(in_srgb,var(--accent)_22%,transparent)] sm:px-10 md:px-14 md:py-16 ${LIGHT_CARD_GRADIENT_CLASSES}`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_100%_0%,color-mix(in_srgb,var(--accent)_14%,transparent),transparent_55%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(9_9_11/0.07)_1px,transparent_1px)] bg-size-[24px_24px] mask-[linear-gradient(to_left,black,transparent_70%)]" />

        <div className="relative grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
          <div>
            <BetaStatusBadge />
            <h2 className="mt-5 text-[32px] leading-10 md:text-[44px] md:leading-13">
              Be a beta user.
              <span className="block text-secondary">Or help build it.</span>
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-7">
              Killobyte is early, and the people using it now shape what it becomes. Join the beta to try new features first, or sign up as a contributor and help us build them.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <AnimatedLink href="/beta" className="group px-5 sm:px-6">
                Join the beta
                <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
              </AnimatedLink>
              <span className="font-mono text-[11px] text-secondary">Takes 30 seconds · Just your name and email</span>
            </div>
          </div>

          <ul className="flex flex-col gap-3">
            {BETA_PERKS.map((perk) => <BetaPerkItem key={perk.title} perk={perk} />)}
          </ul>
        </div>
      </RiseIn>
    </section>
  );
}
