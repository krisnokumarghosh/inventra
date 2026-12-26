import type { Metadata } from "next";
import ReservationsPage from "@/components/dashboard/sales-orders/ReservationsPage";

export const metadata: Metadata = { title: "Reservations — Inventra" };

export default async function SalesManagerReservationsPage({ searchParams }: PageProps<"/dashboard/sales-manager/reservations">) {
  return <ReservationsPage role="SALES_MANAGER" searchParams={await searchParams} />;
}
