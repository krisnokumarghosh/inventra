import type { Prisma } from "@/generated/prisma/client";
import type { ApiMember } from "@/lib/core/member";
import { pageOf } from "@/lib/core/page";
import { prisma } from "@/lib/prisma";
import { AUDIT_ENTITIES, isDay, nextDay, type AuditList } from "@/lib/audit";

/** Milliseconds the zone is ahead of UTC at that instant. */
function offsetAt(instant: number, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(instant)
      .map((part) => [part.type, part.value]),
  );
  const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return wall - Math.floor(instant / 1000) * 1000;
}

/** The instant midnight starts on that day in the organization's time zone, so a day filter follows local time. */
function startOfDay(day: string, timeZone: string) {
  const [year, month, date] = day.split("-").map(Number);
  const wall = Date.UTC(year, month - 1, date);
  const first = wall - offsetAt(wall, timeZone);
  return new Date(wall - offsetAt(first, timeZone));
}

/** The organization's audit entries: read only, searched, filtered and split into pages. Newest first unless asked otherwise. */
export async function listAuditEntries({ organizationId, timezone }: ApiMember, params: URLSearchParams): Promise<AuditList> {
  const search = params.get("q")?.trim().slice(0, 100) ?? "";
  const entity = params.get("entity");
  const result = params.get("result");
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const where: Prisma.AuditLogWhereInput = { organizationId };
  if (entity && Object.hasOwn(AUDIT_ENTITIES, entity)) where.entity = entity;
  if (result === "succeeded") where.success = true;
  if (result === "refused") where.success = false;
  if (isDay(from) || isDay(to)) {
    where.createdAt = {
      ...(isDay(from) && { gte: startOfDay(from, timezone) }),
      ...(isDay(to) && { lt: startOfDay(nextDay(to), timezone) }),
    };
  }
  if (search) {
    where.OR = [
      { summary: { contains: search, mode: "insensitive" } },
      { user: { name: { contains: search, mode: "insensitive" } } },
      { user: { email: { contains: search, mode: "insensitive" } } },
    ];
  }

  const total = await prisma.auditLog.count({ where });
  const { page, pages, skip, take } = await pageOf(params.get("page"), total);
  const direction = params.get("dir") === "asc" ? "asc" : "desc";

  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: [{ createdAt: direction }, { id: direction }],
    skip,
    take,
    select: { id: true, summary: true, entity: true, success: true, createdAt: true, user: { select: { name: true, email: true } } },
  });

  return {
    entries: rows.map(({ createdAt, user, ...row }) => ({ ...row, createdAt: createdAt.toISOString(), user })),
    total,
    page,
    pages,
  };
}
