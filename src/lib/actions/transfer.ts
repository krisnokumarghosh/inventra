"use server";

import { send } from "@/lib/core/send";
import { serverFetch } from "@/lib/core/server";
import type { CreateTransferResult, TransferActionInput, TransferActionResult, TransferInput, TransferOptions } from "@/lib/transfer";

export async function loadTransferOptions() {
  return serverFetch<TransferOptions>("/api/transfers/options");
}

export async function requestTransfer(input: TransferInput): Promise<CreateTransferResult> {
  return send<CreateTransferResult>("/api/transfers", input);
}

export async function changeTransfer(id: string, input: TransferActionInput): Promise<TransferActionResult> {
  return send<TransferActionResult>(`/api/transfers/${encodeURIComponent(id)}`, input, "PATCH");
}
