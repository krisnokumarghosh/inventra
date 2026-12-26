import type { Metadata } from "next";
import SignOutButton from "@/components/authentication/SignOutButton";
import AcceptInvite from "@/components/onboarding/AcceptInvite";
import PillLink from "@/components/ui/Pill";
import { serverFetch } from "@/lib/core/server";
import { ROLE_LABELS } from "@/lib/dashboard-menu";
import type { Invite } from "@/lib/member";

// The link is a secret, so it is not indexed or passed on to other sites.
export const metadata: Metadata = { title: "Invitation — Inventra", robots: { index: false }, referrer: "no-referrer" };

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const invite = await serverFetch<Invite>(`/api/invite/${encodeURIComponent(token)}`);
  const next = `?next=${encodeURIComponent(`/invite/${token}`)}`;

  return (
    <main className="grid min-h-svh place-items-center px-4 pt-24 pb-10">
      <div className="w-full max-w-lg rounded-2xl bg-sand p-8 max-md:p-5">
        {invite.state === "invalid" ? (
          <>
            <h1 className="type-h3">This link no longer works</h1>
            <p className="mt-3">It may have expired or been used. Ask your admin for a new one.</p>
          </>
        ) : (
          <>
            <h1 className="type-h3 wrap-anywhere">Join {invite.organization}</h1>
            <p className="mt-3">You are invited as {ROLE_LABELS[invite.role]}.</p>
            <div className="mt-8">
              {!invite.signedInAs ? (
                <>
                  <p className="mb-4">Use the email address this invitation was sent to.</p>
                  <div className="flex flex-wrap gap-3">
                    <PillLink href={`/register${next}`} tone="dark">
                      Create account
                    </PillLink>
                    <PillLink href={`/login${next}`} tone="white">
                      Log in
                    </PillLink>
                  </div>
                </>
              ) : invite.belongsTo ? (
                <>
                  <p className="mb-4">
                    You already belong to {invite.belongsTo}. One account can be in one organization.
                  </p>
                  <PillLink href="/dashboard" tone="dark">
                    Dashboard
                  </PillLink>
                </>
              ) : invite.match ? (
                <AcceptInvite token={token} />
              ) : (
                <>
                  <p className="mb-4 break-words">
                    You are signed in as {invite.signedInAs}, but this invitation is for another address. Log out, then open the link again.
                  </p>
                  <SignOutButton />
                </>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
