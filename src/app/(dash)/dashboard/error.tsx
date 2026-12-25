"use client";

import { useEffect } from "react";
import { DashboardErrorScreen } from "@/components/ui/ErrorScreen";
import RetryButton from "@/components/ui/RetryButton";

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <DashboardErrorScreen art="broken" title="Something went wrong" text="We could not load this page. Try again, or pick another page from the menu.">
      <RetryButton retry={retry} />
    </DashboardErrorScreen>
  );
}
