import type { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/list";
import { prisma } from "@/lib/prisma";
import { canEditSuppliers, supplierErrors, type SupplierDetails, type SupplierErrors, type SupplierInput, type SupplierList } from "@/lib/supplier";

const supplierSelect = {
  id: true,
  name: true,
  contactName: true,
  phone: true,
  email: true,
  address: true,
  note: true,
  deliveryDays: true,
  paymentDays: true,
  status: true,
} satisfies Prisma.SupplierSelect;

export async function readSupplierInput(request: Request): Promise<SupplierInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (field: keyof SupplierInput) => (typeof body?.[field] === "string" ? body[field].trim() : "");
  return {
    name: text("name"),
    contactName: text("contactName"),
    phone: text("phone"),
    email: text("email"),
    address: text("address"),
    note: text("note"),
    deliveryDays: text("deliveryDays"),
    paymentDays: text("paymentDays"),
  };
}

/** The shared rules, plus a check that the name is free. */
export async function findSupplierErrors(input: SupplierInput, organizationId: string, id?: string): Promise<SupplierErrors> {
  const errors = supplierErrors(input);
  if (errors.name) return errors;

  const taken = await prisma.supplier.findFirst({
    where: { organizationId, id: { not: id }, name: { equals: input.name, mode: "insensitive" } },
    select: { status: true },
  });
  if (!taken) return errors;
  return { ...errors, name: taken.status === "ARCHIVED" ? "You have an archived supplier with this name. Restore it instead." : "You already have a supplier with this name." };
}

export const toSupplierData = (input: SupplierInput) => ({
  name: input.name,
  contactName: input.contactName || null,
  phone: input.phone || null,
  email: input.email || null,
  address: input.address || null,
  note: input.note || null,
  deliveryDays: input.deliveryDays ? Number(input.deliveryDays) : null,
  paymentDays: input.paymentDays ? Number(input.paymentDays) : null,
});

/** The organization's suppliers: searched, filtered, sorted and split into pages. */
export async function listSuppliers({ organizationId }: ApiMember, params: URLSearchParams): Promise<SupplierList> {
  const contains = { contains: params.get("q")?.trim().slice(0, 100), mode: "insensitive" } as const;
  const status = params.get("status");
  const where: Prisma.SupplierWhereInput = {
    organizationId,
    ...(status !== "all" && { status: status === "archived" ? "ARCHIVED" : "ACTIVE" }),
    ...(contains.contains && {
      OR: [
        { name: contains },
        { contactName: contains },
        { phone: contains },
        { email: contains },
        { products: { some: { product: { OR: [{ name: contains }, { sku: contains }] } } } },
      ],
    }),
  };

  const total = await prisma.supplier.count({ where });
  const { page, pages, skip, take } = pageOf(params.get("page"), total);
  const direction = params.get("dir") === "desc" ? "desc" : "asc";
  const rows = await prisma.supplier.findMany({
    where,
    // Suppliers without a delivery time always come last.
    orderBy: params.get("sort") === "delivery" ? [{ deliveryDays: { sort: direction, nulls: "last" } }, { name: "asc" }, { id: "asc" }] : [{ name: direction }, { id: "asc" }],
    skip,
    take,
    select: { ...supplierSelect, _count: { select: { products: true } } },
  });

  return { suppliers: rows.map(({ _count, ...supplier }) => ({ ...supplier, productCount: _count.products })), total, page, pages };
}

/** One supplier and what they sell, compared with the other suppliers. Null when the organization has no such supplier. */
export async function getSupplierDetails({ organizationId, role }: ApiMember, id: string): Promise<SupplierDetails | null> {
  const supplier = await prisma.supplier.findFirst({ where: { id, organizationId }, select: supplierSelect });
  if (!supplier) return null;

  const rows = await prisma.supplierProduct.findMany({
    where: { supplierId: id, organizationId },
    orderBy: [{ product: { name: "asc" } }, { productId: "asc" }],
    select: { price: true, product: { select: { id: true, name: true, sku: true, image: true, unit: true, status: true } } },
  });
  const productIds = rows.map(({ product }) => product.id);

  const [others, options] = await Promise.all([
    prisma.supplierProduct.findMany({
      where: { organizationId, productId: { in: productIds }, supplierId: { not: id }, supplier: { status: "ACTIVE" } },
      orderBy: [{ price: "asc" }, { supplier: { name: "asc" } }],
      select: { productId: true, price: true, supplier: { select: { id: true, name: true } } },
    }),
    canEditSuppliers(role)
      ? prisma.product.findMany({
          where: { organizationId, status: "ACTIVE", id: { notIn: productIds } },
          orderBy: [{ name: "asc" }, { id: "asc" }],
          select: { id: true, name: true, sku: true, unit: true },
        })
      : [],
  ]);

  return {
    supplier,
    prices: rows.map(({ price, product: { status, ...product } }) => {
      const rival = others.find(({ productId }) => productId === product.id);
      return {
        product: { ...product, archived: status === "ARCHIVED" },
        price: price.toFixed(2),
        rival: rival ? { ...rival.supplier, price: rival.price.toFixed(2) } : null,
      };
    }),
    options,
  };
}
