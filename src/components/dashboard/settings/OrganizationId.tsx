"use client";

import { Button } from "@heroui/react";
import { Copy } from "lucide-react";
import { compactButtonClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";

export default function OrganizationId({ id }: { id: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      successToast("The organization ID was copied.");
    } catch {
      errorToast("Could not copy. Select the ID and copy it yourself.");
    }
  }

  return (
    <section aria-labelledby="organization-id" className="mt-6 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-4 text-sm">
      <div className="min-w-0">
        <h2 id="organization-id" className="font-bold">
          Organization ID
        </h2>
        <p className="font-mono break-all">{id}</p>
        <p className="text-muted">Give this to people who want to ask to join.</p>
      </div>
      <Button onPress={copy} className={compactButtonClass.outline}>
        <Copy aria-hidden="true" className="size-4" /> Copy
      </Button>
    </section>
  );
}
