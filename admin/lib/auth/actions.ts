"use server";

import { redirect } from "next/navigation";
import { isSignInBlocked, recordFailedSignIn } from "./attempt-limit";
import { clearSessionCookie, writeSessionCookie } from "./cookies";
import { matchesAdminCredentials } from "./credentials";
import { signSession } from "./token";

// Reads one typed field, treating anything unexpected as empty.
function readField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, 500) : "";
}

// Checks the typed ID and password and starts a session. Returns the problem, or null when sign-in worked.
async function startSession(formData: FormData) {
  if (isSignInBlocked()) return "Too many wrong attempts. Try again in 15 minutes.";
  try {
    if (!matchesAdminCredentials(readField(formData, "adminId"), readField(formData, "password"))) {
      recordFailedSignIn();
      return "Wrong ID or password.";
    }
    await writeSessionCookie(await signSession());
    return null;
  } catch (error) {
    console.error("Admin sign-in is not set up:", error instanceof Error ? error.message : "Unknown error");
    return "Sign-in is not set up correctly. Check the server log.";
  }
}

// Handles the sign-in form and opens the dashboard when the ID and password are right.
export async function signIn(_previousError: string | null, formData: FormData) {
  const problem = await startSession(formData);
  if (problem) return problem;
  redirect("/");
}

// Ends the admin's session from the header button.
export async function signOut() {
  await clearSessionCookie();
  redirect("/sign-in");
}
