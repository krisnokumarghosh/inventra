"use server";

import type { CreateOrganizationResult, OrganizationInput } from "@/lib/organization";
import { serverMutation } from "@/lib/core/server";

export async function createOrganization(input: OrganizationInput): Promise<CreateOrganizationResult> {
  try {
    return await serverMutation<CreateOrganizationResult>("/api/organizations", input);
  } catch (error) {
    console.error("Create organization request failed", error);
    return { success: false, message: "We could not create your organization. Please try again." };
  }
}
