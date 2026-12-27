import type { Metadata } from "next";
import { redirect } from "next/navigation";
import OrganizationChoice from "@/components/onboarding/OrganizationChoice";
import SignOutButton from "@/components/authentication/SignOutButton";
import { serverFetch } from "@/lib/core/server";
import { requireUser, type Membership } from "@/lib/core/session";
import type { MyJoinRequest } from "@/lib/member";

export const metadata: Metadata = {
  title: "Get set up — Inventra",
  description: "Create or join an organization.",
};

export default async function OnboardingPage() {
  const user = await requireUser();
  if (user.isSuperAdmin) redirect("/super-admin");
  if (await serverFetch<Membership | null>("/api/organizations")) redirect("/dashboard");

  const request = await serverFetch<MyJoinRequest>("/api/join-requests");

  return (
    <main className="min-h-svh px-10 pt-24 pb-10 max-md:px-4 max-md:pt-20">
      <header className="on-dark mb-4 rounded-3xl bg-green p-12 text-white max-md:p-5">
        <h1 className="type-h1 max-w-4xl pt-16 break-words max-md:pt-8">
          Welcome, {user.name}. <span className="type-accent">Set up your workspace</span>
        </h1>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <p className="break-all">Signed in as {user.email}</p>
          <SignOutButton />
        </div>
      </header>

      <OrganizationChoice request={request} />
    </main>
  );
}
