"use client";

import { useEffect } from "react";
import { Link } from "@heroui/react";
import ErrorScreen from "@/components/ui/ErrorScreen";
import RetryButton from "@/components/ui/RetryButton";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <ErrorScreen
      art="broken"
      title={
        <>
          Something <span className="type-accent">tipped over</span>
        </>
      }
      text="We could not load this page. Try again, and if it keeps happening, come back in a few minutes."
    >
      <RetryButton retry={retry} />
      <Link href="/" className="text-base font-bold text-white underline underline-offset-4">
        Go to homepage
      </Link>
    </ErrorScreen>
  );
}
