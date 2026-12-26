import type { Metadata } from "next";
import ReservationsPage from "@/components/dashboard/sales-orders/ReservationsPage";

export const metadata: Metadata = { title: "Reservations — Inventra" };

export default async function ViewerReservationsPage({ searchParams }: PageProps<"/dashboard/viewer/reservations">) {
  return <ReservationsPage role="VIEWER" searchParams={await searchParams} />;
}
