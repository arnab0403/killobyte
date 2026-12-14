import type { Metadata } from "next";
import { SharedFoldersView } from "@/components/shared-folders/shared-folders-view";

export const metadata: Metadata = {
  title: "Shared folders (trial) — Killobyte",
};

// Trial page for optimizing Drive folders the user shared with Killobyte's service account. The API's
// SHARED_FOLDER_TRIAL_ENABLED switch decides whether it works; when off, the page says it is unavailable.
export default function SharedFoldersPage() {
  return <SharedFoldersView />;
}
