import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import HeroBars from "@/components/home/HeroBars";
import OrganizationChoice from "@/components/onboarding/OrganizationChoice";
import SignOutButton from "@/components/onboarding/SignOutButton";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Get set up — Inventra",
  description: "Create or join an organization.",
};

export default async function OnboardingPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  return (
    <main className="flex min-h-svh flex-col overflow-hidden bg-paper pt-16.5">
      <HeroBars side="left" className="w-[47.5%] max-md:w-full" />

      <header className="px-6 pt-20 pb-12 max-md:px-4 max-md:pt-12 max-md:pb-8">
        <h1 className="type-h1 max-w-4xl font-normal break-words text-ink">
          Welcome, {session.user.name}. Set up your workspace.
        </h1>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-ink px-6 py-5 text-base text-ink max-md:px-4">
        <p className="break-all">Signed in as {session.user.email}</p>
        <SignOutButton />
      </div>

      <OrganizationChoice />
    </main>
  );
}
