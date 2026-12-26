"use client";

import { useState, type ReactNode } from "react";
import PillLink, { PillContent, pillClass, type PillTone } from "@/components/ui/Pill";
import { authClient } from "@/lib/auth-client";

type AccountLinkProps = { tone: PillTone; onClick?: () => void };

/** Who is logged in. `loading` is only true until the first answer, so a later re-check causes no flicker. */
export function useAccount() {
  const { data, isPending } = authClient.useSession();
  const [answered, setAnswered] = useState(false);
  if (!isPending && !answered) setAnswered(true);

  return { session: data, loading: isPending && !answered };
}

/** A pulsing pill as big as the button that will take its place. */
function PillSkeleton({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span role="status" className="relative inline-flex w-fit">
      <span className="sr-only">Checking your account</span>
      <span aria-hidden="true" className={`${pillClass(tone)} invisible`}>
        <PillContent tone={tone}>{children}</PillContent>
      </span>
      <span aria-hidden="true" className="absolute inset-0 animate-pulse shape-pill bg-current/20 motion-reduce:animate-none" />
    </span>
  );
}

/** Leads visitors to registration, and people who are logged in to their dashboard. */
export function GetStartedLink({ children = "Get started", ...props }: AccountLinkProps & { children?: ReactNode }) {
  const { session, loading } = useAccount();
  if (loading) return <PillSkeleton tone={props.tone}>{children}</PillSkeleton>;

  return (
    <PillLink href={session ? "/dashboard" : "/register"} {...props}>
      {session ? "Dashboard" : children}
    </PillLink>
  );
}

/** Not shown to people who are already logged in. */
export function LoginLink(props: AccountLinkProps) {
  const { session, loading } = useAccount();
  if (loading) return <PillSkeleton tone={props.tone}>Log in</PillSkeleton>;
  if (session) return null;

  return (
    <PillLink href="/login" {...props}>
      Log in
    </PillLink>
  );
}
