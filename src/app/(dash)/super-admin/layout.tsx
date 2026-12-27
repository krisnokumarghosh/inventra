import type { ReactNode } from "react";
import SuperAdminShell from "@/components/super-admin/SuperAdminShell";
import { requireSuperAdmin } from "@/lib/core/super-admin";

export default async function SuperAdminLayout({ children }: { children: ReactNode }) {
  const user = await requireSuperAdmin();

  return <SuperAdminShell user={{ name: user.name, email: user.email }}>{children}</SuperAdminShell>;
}
