import type { Metadata } from "next";
import { BatchProgressView } from "@/components/batch-progress/batch-progress-view";

export const metadata: Metadata = {
  title: "Compressing Batch — Killobyte",
};

// Live progress page shown while a batch of images is being compressed.
export default function BatchRunningPage() {
  return <BatchProgressView />;
}
