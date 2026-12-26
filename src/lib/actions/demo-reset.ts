"use server";

import { takeResetLink } from "@/lib/reset-email";

export async function getDemoResetLink(email: string) {
  return takeResetLink(email);
}