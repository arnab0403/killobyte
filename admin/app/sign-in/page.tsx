import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { readCurrentAdmin } from "@/lib/auth/require-admin";

export const metadata: Metadata = { title: "Sign in" };

const errorMessages: Record<string, string> = {
  "not-allowed": "That Google account is not an admin. Choose another account.",
  failed: "Sign-in could not be completed. Try again.",
};

// Offers Google sign-in and explains why an earlier attempt was refused.
export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  if (await readCurrentAdmin()) redirect("/");
  const { error } = await searchParams;
  const errorMessage = typeof error === "string" ? errorMessages[error] : undefined;

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <section className="flex w-full max-w-sm flex-col gap-5 rounded-2xl border bg-background p-8 shadow-sm">
        <Image src="/logo.png" alt="" width={40} height={40} className="size-10 rounded-md" />
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl">Killobyte Admin</h1>
          <p className="text-sm">Sign in with an approved Google account.</p>
        </div>
        {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
        {/* A plain link, because this address leaves the app for Google. */}
        <a href="/api/auth/google" className="ui-action-primary">Continue with Google</a>
      </section>
    </main>
  );
}
