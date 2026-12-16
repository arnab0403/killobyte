"use client";

import { useActionState } from "react";
import { giveAccessAction } from "@/modules/beta-requests/beta-requests.actions";

type GiveAccessFormProps = { betaRequestId: string; fullName: string };

// Sends one person their welcome email, and explains any problem beside the button.
export function GiveAccessForm({ betaRequestId, fullName }: GiveAccessFormProps) {
  const [result, submit, isSending] = useActionState(giveAccessAction, null);
  return (
    <form action={submit} className="flex flex-col items-start gap-1">
      <input type="hidden" name="betaRequestId" value={betaRequestId} />
      <button type="submit" disabled={isSending || result?.isGranted} aria-label={`Give access to ${fullName}`} className="ui-action-primary">
        {isSending ? "Sending…" : "Give access"}
      </button>
      {result && (
        <p role={result.isGranted ? "status" : "alert"} className={`max-w-60 whitespace-normal text-xs ${result.isGranted ? "" : "text-destructive"}`}>{result.message}</p>
      )}
    </form>
  );
}
