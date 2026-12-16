import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/sign-in-form";
import { readCurrentAdmin } from "@/lib/auth/require-admin";

export const metadata: Metadata = { title: "Sign in" };

// Shows the sign-in form, or opens the dashboard for someone who is already signed in.
export default async function SignInPage() {
  if (await readCurrentAdmin()) redirect("/");

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <section className="flex w-full max-w-sm flex-col gap-5 rounded-2xl border bg-background p-8 shadow-sm">
        <Image src="/logo.png" alt="" width={40} height={40} className="size-10 rounded-md" />
        <h1 className="text-2xl">Killobyte Admin</h1>
        <SignInForm />
      </section>
    </main>
  );
}
