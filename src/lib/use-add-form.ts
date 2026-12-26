"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

/** Whether the page's "add" form is open. Quick add in the sidebar opens it with "?new=1" in the address. */
export function useAddForm() {
  const [open, setOpen] = useState(false);
  const asked = useSearchParams().has("new");

  function change(next: boolean) {
    setOpen(next);
    // Taken out of the address again, so a refresh does not reopen the form.
    if (!next && asked) window.history.replaceState(null, "", window.location.pathname);
  }

  return [open || asked, change] as const;
}
