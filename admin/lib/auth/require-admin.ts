import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { readSessionCookie } from "./cookies";
import { verifySession } from "./token";

// Reads the signed-in admin once per request, however many pages and services ask.
export const readCurrentAdmin = cache(async () => verifySession(await readSessionCookie()));

// Sends anyone who is not an allowed admin to sign-in. Every service calls this before it reads data.
export async function requireAdmin() {
  const admin = await readCurrentAdmin();
  if (!admin) redirect("/sign-in");
  return admin;
}
