"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { AnimatedButton } from "@/components/motion/animated-action";

type ShareInstructionsProps = {
  serviceAccountEmail: string;
  hasSharedImages: boolean;
};

// Copies the sharing address and briefly confirms it; the address stays visible to copy by hand if this is blocked.
function CopyEmailButton({ email }: { email: string }) {
  const [wasCopied, setWasCopied] = useState(false);

  // Puts the address on the clipboard so the user can paste it into Drive's share box.
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setWasCopied(true);
      setTimeout(() => setWasCopied(false), 2000);
    } catch {
      setWasCopied(false);
    }
  }

  return (
    <AnimatedButton variant="secondary" onClick={() => void copyEmail()} aria-label={`Copy ${email}`}>
      {wasCopied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
      {wasCopied ? "Copied" : "Copy"}
    </AnimatedButton>
  );
}

// Explains how to share a Drive folder with Killobyte, and what that sharing allows.
export function ShareInstructions({ serviceAccountEmail, hasSharedImages }: ShareInstructionsProps) {
  return (
    <details open={!hasSharedImages} className="ui-panel group p-4 text-sm">
      <summary className="cursor-pointer font-semibold text-foreground">
        {hasSharedImages ? "Share another folder" : "Share a Drive folder with Killobyte"}
      </summary>
      <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-secondary">
        <li>In Google Drive, right-click the folder with your photos and choose <strong className="text-foreground">Share</strong>.</li>
        <li className="flex flex-col gap-2">
          <span>Add this address as a <strong className="text-foreground">Viewer</strong>. You can turn off “Notify people”.</span>
          <span className="flex flex-wrap items-center gap-2">
            <code className="break-all rounded-md border bg-background px-2 py-1 text-xs text-foreground">{serviceAccountEmail}</code>
            <CopyEmailButton email={serviceAccountEmail} />
          </span>
        </li>
        <li>Come back here and press <strong className="text-foreground">Refresh</strong>.</li>
      </ol>
      <p className="mt-3 text-xs text-secondary">
        Killobyte can see every photo in a folder you share, including ones you add later. Your originals are never
        changed. Stop sharing the folder in Drive at any time to remove access.
      </p>
    </details>
  );
}
