import type { Metadata } from "next";
import { CompressorWorkspace } from "@/components/compressor/compressor-workspace";

export const metadata: Metadata = {
  title: "Compressor — Killobyte",
};

// Compressor page where users choose codec, quality, and preset for the selected batch.
export default function CompressorPage() {
  return <CompressorWorkspace />;
}
