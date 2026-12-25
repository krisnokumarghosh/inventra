import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { ApiMember } from "@/lib/core/member";
import { WAREHOUSE_LIMITS, warehouseErrors, type WarehouseErrors, type WarehouseInput } from "@/lib/warehouse";

export async function readWarehouseInput(request: Request): Promise<WarehouseInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (field: keyof WarehouseInput) => (typeof body?.[field] === "string" ? body[field].trim() : "");
  return { name: text("name"), address: text("address") };
}

/** The shared rules, plus a check that the name is free. */
export async function findWarehouseErrors(input: WarehouseInput, organizationId: string, id?: string): Promise<WarehouseErrors> {
  const errors = warehouseErrors(input);
  if (errors.name) return errors;

  const taken = await prisma.warehouse.findFirst({
    where: { organizationId, id: { not: id }, name: { equals: input.name, mode: "insensitive" } },
    select: { id: true },
  });
  return taken ? { ...errors, name: "You already have a warehouse with this name." } : errors;
}

/** Whether the plan allows one more. Locks the organization first, so two requests cannot both take the last place. */
export async function hasRoomForWarehouse({ organizationId }: ApiMember, db: Prisma.TransactionClient) {
  await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
  const { plan } = await db.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { plan: true } });
  return (await db.warehouse.count({ where: { organizationId, status: "ACTIVE" } })) < WAREHOUSE_LIMITS[plan];
}
