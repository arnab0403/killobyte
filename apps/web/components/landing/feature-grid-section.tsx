import type { LucideIcon } from "lucide-react";
import {
  Calculator,
  ScanSearch,
  ShieldCheck,
  ArrowLeftRight,
  WandSparkles,
} from "lucide-react";
import { CodeChip, LandingCard } from "./landing-card";
import { RiseIn } from "@/components/motion/rise-in";
import { SectionEyebrow } from "./section-eyebrow";

type FeatureCardHeaderProps = {
  icon: LucideIcon;
  badge: string;
  title: string;
  description: string;
};

// Icon, badge, title, and description shared by every feature card.
function FeatureCardHeader({ icon: Icon, badge, title, description }: FeatureCardHeaderProps) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="flex size-10 items-center justify-center rounded-lg bg-accent/10 ui-accent-ink">
          <Icon className="size-5" />
        </span>
        <CodeChip>{badge}</CodeChip>
      </div>
      <h3 className="mb-1 text-[15px] font-medium">{title}</h3>
      <p className="text-sm leading-6">{description}</p>
    </div>
  );
}

// Inset panel at the bottom of a feature card that holds a small visual detail.
function FeatureCardFooter({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`mt-6 rounded border bg-surface p-2 font-mono text-[11px] ${className}`}
    >
      {children}
    </div>
  );
}

// Compact label/value row used in feature card footers.
function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-secondary">{label}</span>
      <span className="font-semibold text-foreground">{value}</span>
    </div>
  );
}

// Product capability overview laid out as a bento grid.
export function FeatureGridSection() {
  return (
    <section className="w-full bg-background px-6 py-16 md:px-[8%] md:py-28">
      <div className="mx-auto max-w-6xl">
        <RiseIn revealOnScroll className="mb-12 flex flex-col items-center text-center">
          <SectionEyebrow className="mb-1">Utility Engine Spec</SectionEyebrow>
          <h2 className="text-[32px] leading-10">
            Precision controls for massive media libraries
          </h2>
          <p className="mt-1 max-w-xl text-[15px] leading-6">
            Built for photographers, designers, and high-volume Google Workspace
            users who need predictable reduction without quality lottery.
          </p>
        </RiseIn>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <RiseIn revealOnScroll className="h-full" delaySeconds={0*0.12}>
          <LandingCard>
            <FeatureCardHeader
              icon={ScanSearch}
              badge="Automatic"
              title="Intelligent Batch Scanning"
              description="Deep scans your Drive hierarchy, isolating bloated uncompressed DSLR outputs, smartphone RAW captures, and duplicate screenshots."
            />
            <FeatureCardFooter className="flex flex-col gap-1.5">
              <MetricRow label="IMG_8922_RAW.CR2" value="42.4 MB" />
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div className="h-full w-4/5 bg-primary" />
              </div>
            </FeatureCardFooter>
          </LandingCard>
          </RiseIn>

          <RiseIn revealOnScroll className="h-full" delaySeconds={0.05}>
          <LandingCard>
            <FeatureCardHeader
              icon={WandSparkles}
              badge="DSSIM Guided"
              title="Perceptual Quality Engine"
              description="Guarantees visual parity using structural similarity matrices. High-frequency textures like hair, sand, and text remain tack-sharp."
            />
            <FeatureCardFooter>
              <MetricRow label="Target Metric" value="> 0.998 SSIM Strict" />
            </FeatureCardFooter>
          </LandingCard>
          </RiseIn>

          <RiseIn revealOnScroll className="h-full" delaySeconds={0.1}>
          <LandingCard>
            <FeatureCardHeader
              icon={Calculator}
              badge="Pre-Flight"
              title="Storage Reclaim Calculator"
              description="Simulate recovery totals before changing a single file. Know exactly how many gigabytes you will reclaim and cost saved on Google One."
            />
            <FeatureCardFooter>
              <MetricRow label="Estimated Reclaim" value="+112.4 GB Clean" />
            </FeatureCardFooter>
          </LandingCard>
          </RiseIn>

          <RiseIn revealOnScroll className="h-full md:col-span-2">
            <PrivacyFeatureCard />
          </RiseIn>

          <RiseIn revealOnScroll className="h-full" delaySeconds={0*0.12}>
          <LandingCard>
            <FeatureCardHeader
              icon={ArrowLeftRight}
              badge="Multi-Format"
              title="AVIF, WebP, & MozJPEG"
              description="Intelligent codec targeting. Converts older heavy formats into ultra-compact modern standards automatically readable by Google Photos."
            />
            <div className="mt-6 flex gap-1.5">
              {[".WEBP", ".AVIF", ".JPG"].map((format) => (
                <span
                  key={format}
                  className="rounded border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                >
                  {format}
                </span>
              ))}
            </div>
          </LandingCard>
          </RiseIn>
        </div>
      </div>
    </section>
  );
}

// Wide card that highlights the zero-egress, on-device privacy guarantees.
function PrivacyFeatureCard() {
  return (
    <LandingCard>
      <div className="flex flex-col justify-between gap-3 md:flex-row">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <ShieldCheck className="size-[22px] text-foreground" />
            <h3 className="text-[15px] font-medium">
              Audited Client-Side Cryptography &amp; WASM Sandbox
            </h3>
          </div>
          <p className="max-w-lg text-[13px] leading-5">
            Your media never hits an Killobyte relay server. Code runs in your
            personal browser context using Web Workers and zero persistent
            remote logging.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrivacyStat value="0 MB" label="Server Egress" />
          <PrivacyStat value="100%" label="On-Device Execution" />
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap items-center gap-3 rounded border bg-surface p-2 font-mono text-[11px] text-foreground">
        {["TLS 1.3 Direct", "CSP Sandbox Enforced", "Zero Analytics On Pixels"].map(
          (guarantee) => (
            <li key={guarantee} className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-primary" />
              {guarantee}
            </li>
          ),
        )}
      </ul>
    </LandingCard>
  );
}

// Large number with a caption, shown inside the privacy card.
function PrivacyStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded border bg-surface px-3 py-1.5 text-center">
      <span className="block text-lg font-semibold text-foreground">{value}</span>
      <span className="font-mono text-[11px] text-secondary">{label}</span>
    </div>
  );
}
