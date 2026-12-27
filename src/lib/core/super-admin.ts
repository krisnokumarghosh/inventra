import { redirect } from "next/navigation";
import { getUserSession, requireUser } from "./session";

/** For Super Admin pages. Everyone else is turned away. */
export async function requireSuperAdmin() {
  const user = await requireUser();
  if (!user.isSuperAdmin) redirect("/unauthorized");

  return user;
}

/** For /api/super-admin routes: the Super Admin who is calling, or null. */
export async function getApiSuperAdmin() {
  const user = await getUserSession();
  return user?.isSuperAdmin ? user : null;
}
