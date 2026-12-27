"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Check, X } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import { decideAdjustment } from "@/lib/actions/adjustment";
import { REASON_LABELS, type PendingAdjustments } from "@/lib/adjustment";
import { compactButtonClass } from "@/lib/styles";

type Choice = { id: string; decision: "APPROVED" | "REJECTED" };

/** Corrections that wait for an owner or admin. `dates` are formatted on the server, in the organization's time zone. */
export default function PendingRequests({ requests, total, dates, canDecide }: PendingAdjustments & { dates: string[]; canDecide: boolean }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const approving = choice?.decision === "APPROVED";

  return (
    <section aria-labelledby="pending-title" className="mt-6 rounded-xl border border-line p-4">
      <h2 id="pending-title" className="font-bold">
        Waiting for approval ({total})
      </h2>
      <p className="mt-0.5 text-sm text-muted">The stock does not change until an owner or admin approves.</p>
      <ul className="mt-2 divide-y divide-line text-sm">
        {requests.map(({ id, summary, reason, note, requestedBy, mine, createdAt }, index) => (
          <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            <div className="min-w-0 flex-1 basis-60">
              <p className="font-bold wrap-anywhere">{summary}</p>
              <p className="wrap-anywhere text-muted">
                {REASON_LABELS[reason]}
                {note && `: ${note}`} · {requestedBy} · <time dateTime={createdAt}>{dates[index]}</time>
              </p>
            </div>
            {canDecide && (
              <div className="flex gap-2">
                <Button onPress={() => setChoice({ id, decision: "REJECTED" })} className={compactButtonClass.plain}>
                  <X aria-hidden="true" className="size-4" /> Reject
                </Button>
                {!mine && (
                  <Button onPress={() => setChoice({ id, decision: "APPROVED" })} className={compactButtonClass.outline}>
                    <Check aria-hidden="true" className="size-4" /> Approve
                  </Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {total > requests.length && <p className="text-sm text-muted">The oldest {requests.length} are shown.</p>}

      <StatusDialog
        isOpen={choice !== null}
        onClose={() => setChoice(null)}
        icon={approving ? Check : X}
        label={approving ? "Approve" : "Reject"}
        name="this adjustment"
        text={approving ? "The stock changes now and it goes into the history, which cannot be erased." : "The stock stays as it is. To try again, a new request is needed."}
        done={approving ? "The adjustment was approved." : "The adjustment was rejected."}
        onConfirm={() => decideAdjustment(choice?.id ?? "", choice?.decision ?? "REJECTED")}
      />
    </section>
  );
}
