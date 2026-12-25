import type { Metadata } from "next";
import DashboardHome from "@/components/dashboard/DashboardHome";

export const metadata: Metadata = {
  title: "Dashboard — Inventra",
};

export default function WarehouseManagerPage() {
  return <DashboardHome role="WAREHOUSE_MANAGER" />;
}
