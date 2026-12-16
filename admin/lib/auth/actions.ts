"use server";

import { redirect } from "next/navigation";
import { clearSessionCookie } from "./cookies";

// Ends the admin's session from the sidebar button.
export async function signOut() {
  await clearSessionCookie();
  redirect("/sign-in");
}
