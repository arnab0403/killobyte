import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Compressor — Killobyte",
};

// Sends legacy compressor links to the real Drive image selection flow.
export default function CompressorPage() {
  redirect("/gallery");
}
