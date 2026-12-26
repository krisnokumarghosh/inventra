import type { Metadata } from "next";
import ReservationsPage from "@/components/dashboard/sales-orders/ReservationsPage";

export const metadata: Metadata = { title: "Reservations — Inventra" };

export default async function AdminReservationsPage({ searchParams }: PageProps<"/dashboard/admin/reservations">) {
  return <ReservationsPage role="ADMIN" searchParams={await searchParams} />;
}
