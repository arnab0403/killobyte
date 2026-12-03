import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Drive Optimization — Killobyte",
};

// Sends old quick-job links to the gallery where users select images first.
export default function DriveJobPage() {
  redirect("/gallery");
}
