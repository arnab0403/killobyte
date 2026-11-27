import Link from "next/link";
import { Cpu, HardDrive, Lock, ShieldCheck } from "lucide-react";

const BRAND_POINTS = [
  {
    icon: Cpu,
    title: "Compressed in your browser",
    description: "WebAssembly does the work on your device, so nothing is uploaded.",
  },
  {
    icon: ShieldCheck,
    title: "Originals backed up first",
    description: "Every file is copied to a backup folder before it is replaced.",
  },
  {
    icon: Lock,
    title: "You choose the files",
    description: "Killobyte only touches the images you pick, never your whole Drive.",
  },
];

// Dark left panel of the connect page that explains why Killobyte is safe to connect.
export function AuthBrandPanel() {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-neutral bg-[radial-gradient(ellipse_at_18%_45%,color-mix(in_srgb,var(--accent)_30%,transparent),transparent_70%)] p-12 text-white lg:flex">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.12)_1px,transparent_1px)] [background-size:24px_24px]" />

      <Link href="/" className="relative flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-white text-primary">
          <HardDrive className="size-4" />
        </span>
        <span className="text-lg font-semibold tracking-tight">Killobyte</span>
      </Link>

      <div className="relative flex max-w-md flex-col gap-8">
        <div className="flex flex-col gap-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-white/60">
            Zero-knowledge compression
          </span>
          <h2 className="text-4xl font-semibold leading-tight tracking-tight text-white">
            Free up Drive space. Your photos never leave your device.
          </h2>
        </div>

        <ul className="flex flex-col gap-5">
          {BRAND_POINTS.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10">
                <Icon className="size-4" />
              </span>
              <div className="flex flex-col">
                <span className="text-[15px] font-medium text-white">{title}</span>
                <span className="text-sm leading-6 text-white/75">
                  {description}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative font-mono text-[11px] text-white/50">
        Google Drive API v3 · drive.file scope · WASM core v2.4
      </p>
    </div>
  );
}
