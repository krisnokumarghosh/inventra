import type { MemberRole, Plan, WarehouseStatus } from "@/generated/prisma/enums";

export const WAREHOUSE_EDITORS: MemberRole[] = ["OWNER", "ADMIN", "WAREHOUSE_MANAGER"];
export const canEditWarehouses = (role: MemberRole) => WAREHOUSE_EDITORS.includes(role);

/** Active warehouses per plan, as promised on the homepage. */
export const WAREHOUSE_LIMITS: Record<Plan, number> = { STARTER: 1, GROWTH: 5, SCALE: Infinity };

export const limitMessage = (plan: Plan) =>
  `Your plan includes ${WAREHOUSE_LIMITS[plan]} active ${WAREHOUSE_LIMITS[plan] === 1 ? "warehouse" : "warehouses"}. Archive one first, or move to a bigger plan.`;

export type Warehouse = { id: string; name: string; address: string | null; status: WarehouseStatus; productCount: number };

export type WarehouseList = { warehouses: Warehouse[]; total: number; page: number; pages: number; activeCount: number };

export type WarehouseInput = { name: string; address: string };
export type WarehouseErrors = Partial<Record<keyof WarehouseInput, string>>;

export type SaveWarehouseResult = { success: true } | { success: false; message: string; errors?: WarehouseErrors };

/** Rules shared by the form and the API. */
export function warehouseErrors({ name, address }: WarehouseInput): WarehouseErrors {
  const errors: WarehouseErrors = {};
  if (!name.trim()) errors.name = "Enter the warehouse’s name.";
  else if (name.trim().length > 60) errors.name = "Name must be 60 characters or fewer.";
  if (address.trim().length > 200) errors.address = "Address must be 200 characters or fewer.";
  return errors;
}

export const WAREHOUSE_FILTER = ["q", "status", "sort", "dir", "page"] as const;
