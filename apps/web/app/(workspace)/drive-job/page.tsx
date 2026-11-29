import type { Metadata } from "next";
import { DriveImageJob } from "@/components/drive/drive-image-job";

export const metadata: Metadata = {
  title: "Drive Optimization — Killobyte",
};

// Runs the real Express-backed Google Drive image optimization workflow.
export default function DriveJobPage() {
  return <DriveImageJob />;
}
