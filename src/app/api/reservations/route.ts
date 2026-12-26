import { SIGNED_OUT, getApiMember, refuse } from "@/lib/core/member";
import { listReservations } from "@/lib/core/sales-orders";
import { findMenuItem } from "@/lib/dashboard-menu";

export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);
  if (!findMenuItem("reservations")?.roles.includes(member.role)) return refuse("Your role cannot open reservations.", 403);

  return Response.json(await listReservations(member, new URL(request.url).searchParams));
}
