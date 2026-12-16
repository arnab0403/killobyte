"use client";

import { useActionState } from "react";
import { signIn } from "@/lib/auth/actions";

// Asks for the admin ID and password and explains a refused attempt.
export function SignInForm() {
  const [problem, submit, isSigningIn] = useActionState(signIn, null);
  return (
    <form action={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        ID
        <input name="adminId" autoComplete="username" autoCapitalize="none" required autoFocus className="ui-input font-normal" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Password
        <input name="password" type="password" autoComplete="current-password" required className="ui-input font-normal" />
      </label>
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      <button type="submit" disabled={isSigningIn} className="ui-action-primary">{isSigningIn ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
