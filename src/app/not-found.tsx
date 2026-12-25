import type { Metadata } from "next";
import ErrorScreen from "@/components/ui/ErrorScreen";
import PillLink from "@/components/ui/Pill";

export const metadata: Metadata = {
  title: "Page not found — Inventra",
};

export default function NotFound() {
  return (
    <ErrorScreen
      art="missing"
      title={
        <>
          This page is <span className="type-accent">not on the shelf</span>
        </>
      }
      text="The address may be mistyped, or the page may have moved."
    >
      <PillLink href="/" tone="yellow" className="h-11.5! text-base!">
        Go to homepage
      </PillLink>
    </ErrorScreen>
  );
}
