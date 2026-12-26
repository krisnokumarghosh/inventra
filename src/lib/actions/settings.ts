"use server";

import { send } from "@/lib/core/send";
import type { OrganizationInput } from "@/lib/organization";
import type { SettingsResult } from "@/lib/settings";

export async function saveSettings(input: OrganizationInput): Promise<SettingsResult> {
  return send<SettingsResult>("/api/settings", input, "PATCH");
}
