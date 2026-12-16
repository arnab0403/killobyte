import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { takeSignInCookie, writeSessionCookie } from "@/lib/auth/cookies";
import { finishGoogleSignIn } from "@/lib/auth/google";
import { signSession, verifySignInAttempt } from "@/lib/auth/token";

// Completes the sign-in and reports which page the browser should open next.
async function completeSignIn(request: NextRequest) {
  try {
    const attempt = await verifySignInAttempt(await takeSignInCookie());
    const code = request.nextUrl.searchParams.get("code");
    if (!attempt || !code || request.nextUrl.searchParams.get("state") !== attempt.state) return "/sign-in?error=failed";

    const admin = await finishGoogleSignIn(code, attempt);
    if (!admin) return "/sign-in?error=not-allowed";
    await writeSessionCookie(await signSession(admin));
    return "/";
  } catch (error) {
    console.error("Admin sign-in failed:", error instanceof Error ? error.message : "Unknown error");
    return "/sign-in?error=failed";
  }
}

// Receives the browser back from Google.
export async function GET(request: NextRequest) {
  redirect(await completeSignIn(request));
}
