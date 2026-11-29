import { BadgeCheck } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";
import { CardHeading, CompressorCard } from "./compressor-card";
import {
  CODECS,
  MAX_QUALITY,
  MIN_QUALITY,
  PRESETS,
  type CodecId,
  type PresetId,
} from "./compressor-data";

type PresetCardProps = {
  selectedPresetId: PresetId;
  onSelectPreset: (presetId: PresetId) => void;
};

// Three-way switch for the Balanced, Max Save, and Archive presets.
export function PresetCard({ selectedPresetId, onSelectPreset }: PresetCardProps) {
  const selectedPreset = PRESETS.find((preset) => preset.id === selectedPresetId);

  return (
    <CompressorCard className="gap-4">
      <CardHeading
        title="Optimization Preset"
        hint={`Profile: ${selectedPreset?.label}`}
      />
      <div className="grid grid-cols-3 gap-1 rounded-lg border bg-surface-muted p-1">
        {PRESETS.map((preset) => {
          const isSelected = preset.id === selectedPresetId;

          return (
            <AnimatedButton
              variant="plain"
              key={preset.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectPreset(preset.id)}
              className={`rounded-md border border-transparent px-1 py-2 text-center transition-colors duration-200 motion-reduce:transition-none ${
                isSelected
                  ? "border-accent/30 bg-accent/10 ui-accent-ink shadow-sm"
                  : "text-secondary hover:bg-background hover:text-foreground"
              }`}
            >
              <span className="block text-[13px] font-medium leading-tight">
                {preset.label}
              </span>
              <span
                className={`mt-0.5 block text-[10px] sm:text-[11px] ${
                  isSelected ? "text-current" : "text-secondary"
                }`}
              >
                {preset.caption}
              </span>
            </AnimatedButton>
          );
        })}
      </div>
    </CompressorCard>
  );
}

type CodecCardProps = {
  selectedCodecId: CodecId;
  onSelectCodec: (codecId: CodecId) => void;
};

// Radio list for choosing the output file format.
export function CodecCard({ selectedCodecId, onSelectCodec }: CodecCardProps) {
  return (
    <CompressorCard className="gap-4">
      <CardHeading title="Target Codec Format" hint="Chromium & Drive Compatible" />
      <div className="flex flex-col gap-2">
        {CODECS.map((codec) => {
          const isSelected = codec.id === selectedCodecId;

          return (
            <label
              key={codec.id}
              className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 transition-colors duration-200 motion-reduce:transition-none ${
                isSelected
                  ? "border-accent/45 bg-accent/5"
                  : "bg-background hover:bg-surface"
              }`}
            >
              <input
                type="radio"
                name="codec"
                value={codec.id}
                checked={isSelected}
                onChange={() => onSelectCodec(codec.id)}
                className="mt-1 size-4 cursor-pointer accent-accent"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <span
                    className={`text-sm text-foreground ${
                      isSelected ? "font-semibold" : "font-medium"
                    }`}
                  >
                    {codec.label}
                  </span>
                  <span
                    className={`max-w-full rounded px-2 py-0.5 font-mono text-[11px] ${
                      isSelected
                        ? "bg-accent/10 font-semibold ui-accent-ink"
                        : "text-secondary"
                    }`}
                  >
                    {codec.badge}
                  </span>
                </div>
                <p className="mt-0.5 text-sm leading-5">{codec.description}</p>
              </div>
            </label>
          );
        })}
      </div>
    </CompressorCard>
  );
}

type QualityCardProps = {
  quality: number;
  fidelityPercent: number;
  onQualityChange: (quality: number) => void;
};

// Slider for the perceptual quality level, with the resulting fidelity estimate.
export function QualityCard({ quality, fidelityPercent, onQualityChange }: QualityCardProps) {
  return (
    <CompressorCard className="gap-4">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <label htmlFor="quality-slider" className="text-[13px] font-medium text-foreground">
            Perceptual Quality Level
          </label>
          <span className="text-[11px] text-secondary">
            Butteraugli Psychoacoustic Metric
          </span>
        </div>
        <div className="flex items-baseline gap-1 rounded-md border border-accent/20 bg-accent/10 px-2.5 py-1">
          <span className="font-mono text-sm font-bold ui-accent-ink">
            {quality}
          </span>
          <span className="font-mono text-[11px] text-secondary">%</span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 pt-1.5">
        <input
          id="quality-slider"
          type="range"
          min={MIN_QUALITY}
          max={MAX_QUALITY}
          value={quality}
          onChange={(event) => onQualityChange(Number(event.target.value))}
          className="h-5 w-full cursor-pointer border-0 bg-transparent p-0 accent-accent"
        />
        <div className="flex items-center justify-between gap-2 px-0.5 font-mono text-[11px] text-secondary">
          <span>Q{MIN_QUALITY} (Max Ratio)</span>
          <span className="font-semibold text-foreground">
            Lossless Threshold (80-85%)
          </span>
          <span>Q{MAX_QUALITY} (Master)</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 rounded-lg border bg-surface-muted p-2 text-xs text-secondary">
        <BadgeCheck className="size-4 shrink-0 text-foreground" />
        <span>
          <strong className="font-semibold text-foreground">
            {fidelityPercent.toFixed(1)}% perceptual fidelity
          </strong>{" "}
          — Artifacts are mathematically indistinguishable under human gaze at 1x
          resolution.
        </span>
      </div>
    </CompressorCard>
  );
}
