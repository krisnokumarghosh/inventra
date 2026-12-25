import type { Metadata } from "next";
import ErrorScreen from "@/components/ui/ErrorScreen";
import PillLink from "@/components/ui/Pill";

export const metadata: Metadata = {
  title: "No access — Inventra",
};

/** Where requireRole sends people whose role cannot open a page. */
export default function UnauthorizedPage() {
  return (
    <ErrorScreen
      art="locked"
      title={
        <>
          Your role can’t open <span className="type-accent">this page</span>
        </>
      }
      text="If you need it for your work, ask the owner of your organization to change your role."
    >
      <PillLink href="/dashboard" tone="yellow" className="h-11.5! text-base!">
        Back to dashboard
      </PillLink>
    </ErrorScreen>
  );
}
