import type { Metadata } from "next";
import ReservationsPage from "@/components/dashboard/sales-orders/ReservationsPage";

export const metadata: Metadata = { title: "Reservations — Inventra" };

export default async function OwnerReservationsPage({ searchParams }: PageProps<"/dashboard/owner/reservations">) {
  return <ReservationsPage role="OWNER" searchParams={await searchParams} />;
}
