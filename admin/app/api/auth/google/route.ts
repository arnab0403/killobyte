import { redirect } from "next/navigation";
import { writeSignInCookie } from "@/lib/auth/cookies";
import { beginGoogleSignIn } from "@/lib/auth/google";
import { signSignInAttempt } from "@/lib/auth/token";

// Starts a Google sign-in and remembers it in this browser.
export async function GET() {
  const { url, attempt } = await beginGoogleSignIn();
  await writeSignInCookie(await signSignInAttempt(attempt));
  redirect(url);
}
