"use server";

import { send } from "@/lib/core/send";
import type { SettingsInput, SettingsResult } from "@/lib/settings";

export async function saveSettings(input: SettingsInput): Promise<SettingsResult> {
  return send<SettingsResult>("/api/settings", input, "PATCH");
}

/** `logo` is the picture as a data address, or "" to remove it. */
export async function saveLogo(logo: string) {
  return send("/api/settings/logo", { logo }, "PUT");
}
