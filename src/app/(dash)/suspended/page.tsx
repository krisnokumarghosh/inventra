import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SignOutButton from "@/components/authentication/SignOutButton";
import ErrorScreen from "@/components/ui/ErrorScreen";
import { getMembership, requireUser } from "@/lib/core/session";

export const metadata: Metadata = { title: "Organization suspended — Inventra" };

export default async function SuspendedPage() {
  const user = await requireUser();
  const membership = await getMembership(user.id);
  if (membership?.organization.status !== "SUSPENDED") redirect("/dashboard");

  return (
    <ErrorScreen
      art="locked"
      title={
        <>
          Your organization is <span className="type-accent">suspended</span>
        </>
      }
      text="Nobody can open its data until it is reactivated. Contact Inventra support."
    >
      <SignOutButton />
    </ErrorScreen>
  );
}
