import { DashboardErrorScreen } from "@/components/ui/ErrorScreen";
import PillLink from "@/components/ui/Pill";

export default function DashboardNotFound() {
  return (
    <DashboardErrorScreen art="missing" title="Page not found" text="This page does not exist in your dashboard. Pick another one from the menu.">
      <PillLink href="/dashboard" tone="yellow" className="h-11.5! text-base!">
        Back to dashboard
      </PillLink>
    </DashboardErrorScreen>
  );
}
