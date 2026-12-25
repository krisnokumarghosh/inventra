"use client";

import { useTransition } from "react";
import { Button } from "@heroui/react";
import { PillContent, pillClass } from "@/components/ui/Pill";

/** Loads the failed part of the page again. */
export default function RetryButton({ retry }: { retry: () => void }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button isPending={pending} onPress={() => startTransition(() => retry())} className={`${pillClass("yellow")} h-11.5! text-base!`}>
      <PillContent tone="yellow" pending={pending}>
        Try again
      </PillContent>
    </Button>
  );
}
