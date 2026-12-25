"use client";

import type { ReactNode } from "react";
import PillLink, { type PillTone } from "@/components/ui/Pill";
import { authClient } from "@/lib/auth-client";

type AccountLinkProps = { tone: PillTone; onClick?: () => void };

/** Leads visitors to registration, and people who are logged in to their dashboard. */
export function GetStartedLink({ children = "Get started", ...props }: AccountLinkProps & { children?: ReactNode }) {
  const { data } = authClient.useSession();

  return (
    <PillLink href={data ? "/dashboard" : "/register"} {...props}>
      {data ? "Dashboard" : children}
    </PillLink>
  );
}

/** Not shown to people who are already logged in. */
export function LoginLink(props: AccountLinkProps) {
  const { data } = authClient.useSession();
  if (data) return null;

  return (
    <PillLink href="/login" {...props}>
      Log in
    </PillLink>
  );
}
