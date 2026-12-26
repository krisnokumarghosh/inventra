"use server";

import { send } from "@/lib/core/send";
import { serverMutation } from "@/lib/core/server";
import type { MemberChange, SaveMemberResult } from "@/lib/member";

export async function inviteMember(email: string, role: string): Promise<SaveMemberResult> {
  return send<SaveMemberResult>("/api/members", { email, role });
}

export async function changeMember(id: string, change: MemberChange): Promise<SaveMemberResult> {
  return send<SaveMemberResult>(`/api/members/${encodeURIComponent(id)}`, change, "PATCH");
}

export async function changeInvitation(id: string, action: "renew" | "cancel"): Promise<SaveMemberResult> {
  return send<SaveMemberResult>(`/api/invitations/${encodeURIComponent(id)}`, { action }, "PATCH");
}

/** Without send(), which would reload the invitation page as "used" before the user has left it. */
export async function acceptInvite(token: string): Promise<SaveMemberResult> {
  return serverMutation<SaveMemberResult>(`/api/invite/${encodeURIComponent(token)}`, {});
}
