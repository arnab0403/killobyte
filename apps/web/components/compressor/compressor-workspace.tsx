"use client";

import { useState } from "react";
import { ActionFooter } from "./action-footer";
import { BatchQueueCard } from "./batch-queue-card";
import { CompressorHeader } from "./compressor-header";
import {
  DEFAULT_CODEC_ID,
  DEFAULT_PRESET_ID,
  PRESETS,
  estimateCompression,
  type CodecId,
  type PresetId,
} from "./compressor-data";
import { CodecCard, PresetCard, QualityCard } from "./settings-cards";
import { SplitPreviewCard } from "./split-preview-card";
import { PrivacyCard, SavingsCard } from "./summary-cards";

const DEFAULT_QUALITY =
  PRESETS.find((preset) => preset.id === DEFAULT_PRESET_ID)?.quality ?? 82;

// Compressor page body: settings on the left, live preview on the right, savings summary below.
export function CompressorWorkspace() {
  const [presetId, setPresetId] = useState<PresetId>(DEFAULT_PRESET_ID);
  const [codecId, setCodecId] = useState<CodecId>(DEFAULT_CODEC_ID);
  const [quality, setQuality] = useState(DEFAULT_QUALITY);
  const estimate = estimateCompression(codecId, quality);

  // Selects a preset and moves the quality slider to that preset's level.
  function selectPreset(nextPresetId: PresetId) {
    const preset = PRESETS.find((option) => option.id === nextPresetId);
    setPresetId(nextPresetId);
    if (preset) setQuality(preset.quality);
  }

  return (
    <div className="flex w-full flex-col gap-8">
      <CompressorHeader />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <PresetCard selectedPresetId={presetId} onSelectPreset={selectPreset} />
          <CodecCard selectedCodecId={codecId} onSelectCodec={setCodecId} />
          <QualityCard
            quality={quality}
            fidelityPercent={estimate.fidelityPercent}
            onQualityChange={setQuality}
          />
        </div>

        <div className="flex flex-col gap-3 lg:sticky lg:top-20 lg:col-span-7">
          <SplitPreviewCard
            quality={quality}
            previewName={estimate.previewName}
            optimizedMegabytes={estimate.sampleOptimizedMegabytes}
            reductionPercent={estimate.sampleReductionPercent}
          />
          <BatchQueueCard />
        </div>
      </div>

      <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
        <SavingsCard
          reductionPercent={estimate.reductionPercent}
          retentionPercent={estimate.retentionPercent}
          forecastedMegabytes={estimate.forecastedMegabytes}
          reclaimedMegabytes={estimate.reclaimedMegabytes}
        />
        <PrivacyCard />
      </div>

      <ActionFooter />
    </div>
  );
}
