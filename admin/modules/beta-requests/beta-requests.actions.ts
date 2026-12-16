"use server";

import { revalidatePath } from "next/cache";
import { giveBetaAccess } from "./beta-requests.service";
import type { GiveAccessResult } from "./beta-requests.types";

// Handles a Give access click. The service checks for an admin, because this can be called without the page.
export async function giveAccessAction(_previous: GiveAccessResult, formData: FormData): Promise<GiveAccessResult> {
  const betaRequestId = formData.get("betaRequestId");
  if (typeof betaRequestId !== "string") return { isGranted: false, message: "That request is not valid." };
  const result = await giveBetaAccess(betaRequestId);
  revalidatePath("/beta-requests");
  return result;
}
