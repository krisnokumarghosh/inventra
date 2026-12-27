import { Prisma } from "@/generated/prisma/client";
import type { ProductUnit, PurchaseRequestStatus } from "@/generated/prisma/enums";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { REQUEST_STATUS, canCancelRequest, canDecideRequest, type RequestDetails, type RequestInput, type RequestList, type RequestOptions } from "@/lib/purchase-request";

/** The organization's requests: searched, filtered, sorted and split into pages. Newest first unless asked otherwise. */
export async function listPurchaseRequests({ organizationId }: ApiMember, params: URLSearchParams): Promise<RequestList> {
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const status = params.get("status");
  const wanted = status && Object.hasOwn(REQUEST_STATUS, status) ? (status as PurchaseRequestStatus) : undefined;
  /** "PR-0012" and "12" both find request 12. */
  const digits = /^(?:pr-?)?0*(\d{1,9})$/i.exec(search)?.[1];

  const where: Prisma.PurchaseRequestWhereInput = {
    organizationId,
    ...(wanted && { status: wanted }),
    ...(search && {
      OR: [
        ...(digits ? [{ number: Number(digits) }] : []),
        { requestedBy: { name: { contains: search, mode: "insensitive" } } },
        { note: { contains: search, mode: "insensitive" } },
      ],
    }),
  };

  const total = await prisma.purchaseRequest.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);

  const direction: "asc" | "desc" = params.get("dir") === "asc" ? "asc" : "desc";
  const sort = params.get("sort");
  const order: Prisma.PurchaseRequestOrderByWithRelationInput[] =
    sort === "requester" ? [{ requestedBy: { name: direction } }, { number: "desc" }]
    : sort === "status" ? [{ status: direction }, { number: "desc" }]
    : sort === "created" ? [{ createdAt: direction }]
    : [{ number: sort === "number" ? direction : "desc" }];

  const rows = await prisma.purchaseRequest.findMany({
    where,
    orderBy: order,
    skip,
    take,
    select: {
      id: true,
      number: true,
      status: true,
      createdAt: true,
      decidedAt: true,
      requestedBy: { select: { name: true } },
      _count: { select: { items: true } },
    },
  });

  return {
    requests: rows.map(({ requestedBy, _count, createdAt, decidedAt, ...row }) => ({
      ...row,
      requester: requestedBy.name,
      lines: _count.items,
      createdAt: createdAt.toISOString(),
      decidedAt: decidedAt?.toISOString() ?? null,
    })),
    total,
    page,
    pages,
  };
}

/** One request with its products and history. Null when the organization has no such request. */
export async function getPurchaseRequest(member: ApiMember, id: string): Promise<RequestDetails | null> {
  const { organizationId, role, userId } = member;
  const request = await prisma.purchaseRequest.findFirst({
    where: { id, organizationId },
    include: {
      requestedBy: { select: { name: true } },
      decidedBy: { select: { name: true } },
      items: {
        orderBy: { product: { name: "asc" } },
        select: { productId: true, quantity: true, product: { select: { name: true, sku: true, image: true, unit: true } } },
      },
    },
  });
  if (!request) return null;

  const history = await prisma.auditLog.findMany({
    where: { organizationId, entity: "purchaseRequest", entityId: id, success: true },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, summary: true, createdAt: true, user: { select: { name: true } } },
  });

  const pending = request.status === "PENDING";
  return {
    request: {
      id: request.id,
      number: request.number,
      status: request.status,
      note: request.note,
      requester: request.requestedBy.name,
      requestedById: request.requestedById,
      createdAt: request.createdAt.toISOString(),
      decidedBy: request.decidedBy?.name ?? null,
      decidedAt: request.decidedAt?.toISOString() ?? null,
      decisionNote: request.decisionNote,
    },
    items: request.items.map(({ productId, quantity, product }) => ({ productId, ...product, quantity: quantity.toString() })),
    can: {
      approve: pending && canDecideRequest(role, request.requestedById, userId),
      reject: pending && canDecideRequest(role, request.requestedById, userId),
      cancel: pending && canCancelRequest(role, request.requestedById, userId),
    },
    history: history.map(({ createdAt, user, ...entry }) => ({ ...entry, createdAt: createdAt.toISOString(), user: user.name })),
  };
}

/** Active products the form can offer. */
export async function getRequestOptions({ organizationId }: ApiMember): Promise<RequestOptions> {
  const products = await prisma.product.findMany({
    where: { organizationId, status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, sku: true, unit: true },
  });
  return { products };
}

/** The unit of every active product of the organization among `productIds`. Products not listed here cannot be requested. */
export async function findRequestUnits(organizationId: string, productIds: string[], db: Prisma.TransactionClient = prisma) {
  const products = await db.product.findMany({
    where: { organizationId, status: "ACTIVE", id: { in: productIds } },
    select: { id: true, unit: true },
  });
  return new Map<string, ProductUnit>(products.map(({ id, unit }) => [id, unit]));
}

/** Reads the request body without trusting its shape. */
export async function readRequestInput(request: Request): Promise<RequestInput> {
  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const lines: unknown[] = Array.isArray(body?.lines) ? body.lines : [];

  return {
    note: text(body?.note),
    lines: lines.map((line) => {
      const { productId, quantity } = (line ?? {}) as Record<string, unknown>;
      return { productId: text(productId), quantity: text(quantity) };
    }),
  };
}

/** Reads a decision from the body. The reason is optional and kept short. */
export async function readDecision(request: Request) {
  const body: { action?: unknown; reason?: unknown } | null = await request.json().catch(() => null);
  const action = body?.action;
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  return { action, reason };
}
