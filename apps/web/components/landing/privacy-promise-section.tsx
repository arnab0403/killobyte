import Link from "next/link";
import { ArrowRight, EyeOff, ImageOff, KeyRound, Lock, MousePointerClick, ShieldCheck } from "lucide-react";
import { LEGAL_DETAILS } from "@/components/legal/legal-details";
import { RiseIn } from "@/components/motion/rise-in";
import { LandingCard } from "./landing-card";
import { SectionEyebrow } from "./section-eyebrow";
import {
  DARK_STAGE_ACCENT_INK_CLASSES,
  DARK_STAGE_BODY_CLASSES,
  DARK_STAGE_EYEBROW_CLASSES,
  DARK_STAGE_HEADING_CLASSES,
  DARK_STAGE_ICON_BADGE_CLASSES,
  DARK_STAGE_DIVIDER_CLASSES,
  DARK_STAGE_SECTION_CLASSES,
  DarkStageBackdrop,
} from "./dark-stage";

// Every promise mirrors a statement in the privacy policy, so the landing page never claims more than the service does.
const PRIVACY_PROMISES = [
  {
    icon: ImageOff,
    title: "We never keep your images",
    description: "Photos are processed in memory only long enough to make the smaller copy. No copy of your images is saved on our servers.",
  },
  {
    icon: ShieldCheck,
    title: "Originals stay untouched",
    description: `We never modify, move, share, or delete your files. Compressed copies go to a separate “${LEGAL_DETAILS.driveOutputFolder}” folder in your Drive.`,
  },
  {
    icon: MousePointerClick,
    title: "Only what you choose",
    description: "We read the full contents only of the images you select. For the rest, we see just names, sizes, and thumbnails so you can browse.",
  },
  {
    icon: Lock,
    title: "Encrypted where it matters",
    description: "Every request travels over HTTPS, and your Drive access token is encrypted before it is stored.",
  },
  {
    icon: EyeOff,
    title: "No ads. No selling. No AI training.",
    description: "Your data is never sold, never used for advertising, and never used to train AI models.",
  },
  {
    icon: KeyRound,
    title: "Leave whenever you like",
    description: `Revoke Drive access from your Google Account at any time, or ask us to delete your account and history within ${LEGAL_DETAILS.deletionWindow}.`,
  },
];

const RECORDS_WE_KEEP = [
  "Your Google name, email, and profile picture",
  "An encrypted Drive access token",
  "Job history: file names, sizes, and space saved",
  "Your IP address, to apply the free-use limit",
];

// Lists, without spin, the small set of records Killobyte does keep so the promises above stay honest.
function RecordsWeKeepNote() {
  return (
    <div className="mt-8 rounded-xl border border-tertiary bg-white/3 p-5">
      <p className={`text-sm font-semibold ${DARK_STAGE_HEADING_CLASSES}`}>What we do keep</p>
      <ul className="mt-3 flex flex-col gap-2">
        {RECORDS_WE_KEEP.map((record) => (
          <li key={record} className={`flex items-start gap-2.5 text-[13px] leading-5 ${DARK_STAGE_BODY_CLASSES}`}>
            <span aria-hidden="true" className="mt-1.75 size-1.5 shrink-0 rounded-full bg-accent" />
            {record}
          </li>
        ))}
      </ul>
      <Link
        href="/privacy"
        className={`group mt-4 inline-flex items-center gap-1.5 rounded-sm text-[13px] font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${DARK_STAGE_ACCENT_INK_CLASSES}`}
      >
        Read the full privacy policy
        <ArrowRight aria-hidden="true" className="size-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

// Shows one privacy promise as a translucent card with its icon, headline, and plain-language detail.
function PrivacyPromiseCard({ promise }: { promise: (typeof PRIVACY_PROMISES)[number] }) {
  const Icon = promise.icon;

  return (
    <LandingCard tone="dark" className="justify-start gap-4">
      <span className={DARK_STAGE_ICON_BADGE_CLASSES}>
        <Icon aria-hidden="true" className={`size-5 ${DARK_STAGE_ACCENT_INK_CLASSES}`} />
      </span>
      <div className="flex flex-col gap-1.5">
        <h3 className={`text-base ${DARK_STAGE_HEADING_CLASSES}`}>{promise.title}</h3>
        <p className={`text-sm leading-6 ${DARK_STAGE_BODY_CLASSES}`}>{promise.description}</p>
      </div>
    </LandingCard>
  );
}

// Reassures visitors about how their Drive data is handled before they connect it.
export function PrivacyPromiseSection() {
  return (
    <section id="privacy" className={`scroll-mt-20 ${DARK_STAGE_SECTION_CLASSES} ${DARK_STAGE_DIVIDER_CLASSES}`}>
      <DarkStageBackdrop glow="left" showDotGrid />
      <div className="relative mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,24rem)_1fr] lg:gap-16">
        <RiseIn revealOnScroll className="lg:sticky lg:top-28 lg:self-start">
          <SectionEyebrow className={`mb-1 ${DARK_STAGE_EYEBROW_CLASSES}`}>Privacy by design</SectionEyebrow>
          <h2 className={`text-[32px] leading-10 md:text-[40px] md:leading-11.5 ${DARK_STAGE_HEADING_CLASSES}`}>Your photos stay yours.</h2>
          <p className={`mt-4 text-[15px] leading-7 ${DARK_STAGE_BODY_CLASSES}`}>
            Killobyte touches as little of your data as it can. Images pass through just long enough to get smaller, then they are gone. Nothing is hidden in the fine print.
          </p>
          <RecordsWeKeepNote />
        </RiseIn>
        <div className="grid gap-3 sm:grid-cols-2">
          {PRIVACY_PROMISES.map((promise, index) => (
            <RiseIn key={promise.title} revealOnScroll className="h-full" delaySeconds={index * 0.04}>
              <PrivacyPromiseCard promise={promise} />
            </RiseIn>
          ))}
        </div>
      </div>
    </section>
  );
}
