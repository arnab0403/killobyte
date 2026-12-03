import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Compressing Batch — Killobyte",
};

// Sends legacy simulated progress links to the real Drive gallery.
export default function BatchRunningPage() {
  redirect("/gallery");
}
