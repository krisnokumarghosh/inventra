import type { Prisma } from "@/generated/prisma/client";
import type { DisplaySettings, SettingsDetails } from "@/lib/settings";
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

const PREFERENCES = { dateFormat: true, taxRate: true, defaultUnit: true, holdingRate: true, adjustmentApproval: true } as const;

/** The fields the settings form changes, for reading and comparing. */
export const SETTINGS_SELECT = { name: true, businessType: true, email: true, currency: true, timezone: true, brandColor: true, ...PREFERENCES } as const;

type Row = Prisma.OrganizationGetPayload<{ select: typeof SETTINGS_SELECT }>;

/** A stored row in the shape the form uses: decimals as text, no unit as "". */
export const toSettingsInput = ({ taxRate, holdingRate, defaultUnit, ...row }: Row) => ({
  ...row,
  taxRate: taxRate.toString(),
  holdingRate: holdingRate.toString(),
  defaultUnit: defaultUnit ?? ("" as const),
});

/** Logo, date format, tax rate and default unit. Every member may read these. */
export async function readDisplaySettings(organizationId: string): Promise<DisplaySettings> {
  const { logo, dateFormat, taxRate, defaultUnit } = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: { logo: true, dateFormat: true, taxRate: true, defaultUnit: true },
  });
  return { logo, dateFormat, taxRate: taxRate.toString(), defaultUnit: defaultUnit ?? "" };
}

/** The organization's settings as the form shows them. */
export async function readSettings(organizationId: string): Promise<SettingsDetails | null> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, ...SETTINGS_SELECT },
  });
  if (!organization) return null;

  const { id, ...row } = organization;
  return { id, ...toSettingsInput(row), currencyLocked: await isCurrencyLocked(organizationId) };
}
