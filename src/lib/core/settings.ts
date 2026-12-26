import type { Prisma } from "@/generated/prisma/client";
import type { SettingsDetails } from "@/lib/settings";
import { prisma } from "@/lib/prisma";

/** True once the organization has any product, purchase order, sales order, quotation or supplier payment. */
export async function isCurrencyLocked(organizationId: string, db: Prisma.TransactionClient | typeof prisma = prisma) {
  const [product, purchaseOrder, salesOrder, quotation, payment] = await Promise.all([
    db.product.findFirst({ where: { organizationId }, select: { id: true } }),
    db.purchaseOrder.findFirst({ where: { organizationId }, select: { id: true } }),
    db.salesOrder.findFirst({ where: { organizationId }, select: { id: true } }),
    db.quotation.findFirst({ where: { organizationId }, select: { id: true } }),
    db.supplierPayment.findFirst({ where: { organizationId }, select: { id: true } }),
  ]);
  return Boolean(product || purchaseOrder || salesOrder || quotation || payment);
}

/** The organization's settings as the form shows them. */
export async function readSettings(organizationId: string): Promise<SettingsDetails | null> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, name: true, businessType: true, email: true, currency: true, timezone: true, brandColor: true },
  });
  if (!organization) return null;

  return { ...organization, currencyLocked: await isCurrencyLocked(organizationId) };
}
