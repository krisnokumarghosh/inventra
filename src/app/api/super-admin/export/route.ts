import { SIGNED_OUT, refuse } from "@/lib/core/member";
import { getUserSession } from "@/lib/core/session";
import { getApiSuperAdmin } from "@/lib/core/super-admin";
import { endExpiredTrials } from "@/lib/core/trial";
import { prisma } from "@/lib/prisma";

/** Quoted, and never starting as a formula when a spreadsheet opens it. */
const cell = (value: string | number) => {
  const text = String(value);
  return `"${(typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

async function usage() {
  await endExpiredTrials();
  const rows = await prisma.organization.findMany({
    orderBy: { name: "asc" },
    select: { name: true, plan: true, status: true, _count: { select: { members: true, products: true, warehouses: true, salesOrders: true, purchaseOrders: true } } },
  });
  return [
    ["Organization", "Plan", "Status", "Members", "Products", "Warehouses", "Sales orders", "Purchase orders"],
    ...rows.map(({ name, plan, status, _count }) => [name, plan, status, _count.members, _count.products, _count.warehouses, _count.salesOrders, _count.purchaseOrders]),
  ];
}

async function payments() {
  const rows = await prisma.planPayment.findMany({
    orderBy: { paidAt: "desc" },
    select: { plan: true, amount: true, currency: true, paidAt: true, organization: { select: { name: true } }, user: { select: { name: true, email: true } } },
  });
  return [
    ["Paid at (UTC)", "Organization", "Paid by", "Email", "Plan", "Amount", "Currency"],
    ...rows.map((row) => [row.paidAt.toISOString(), row.organization.name, row.user.name, row.user.email, row.plan, (row.amount / 100).toFixed(2), row.currency.toUpperCase()]),
  ];
}

/** A report as a CSV file, stamped with the time it was made. */
export async function GET(request: Request) {
  if (!(await getApiSuperAdmin())) {
    return (await getUserSession()) ? refuse("Only the Super Admin can export reports.", 403) : refuse(SIGNED_OUT, 401);
  }

  const report = new URL(request.url).searchParams.get("report");
  if (report !== "usage" && report !== "payments") return refuse("Choose a report.", 400);

  const rows = await (report === "usage" ? usage() : payments());
  const stamp = new Date().toISOString().slice(0, 16).replace(":", "-");
  return new Response(`\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="inventra-${report}-${stamp}Z.csv"`, "Cache-Control": "no-store" },
  });
}
