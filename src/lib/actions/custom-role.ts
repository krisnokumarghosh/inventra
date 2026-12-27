"use server";

import { send } from "@/lib/core/send";
import type { CustomRoleInput, SaveRoleResult } from "@/lib/member";

export async function saveCustomRole(id: string | null, input: CustomRoleInput): Promise<SaveRoleResult> {
  return send<SaveRoleResult>(id ? `/api/members/roles/${encodeURIComponent(id)}` : "/api/members/roles", input, id ? "PATCH" : "POST");
}

export async function deleteCustomRole(id: string): Promise<SaveRoleResult> {
  return send<SaveRoleResult>(`/api/members/roles/${encodeURIComponent(id)}`, undefined, "DELETE");
}
