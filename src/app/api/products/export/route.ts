import { SIGNED_OUT, getApiMember, refuse, writeAudit } from "@/lib/core/member";
import { productSelect, productWhere, toProduct } from "@/lib/core/products";
import { unitOf } from "@/lib/product";
import { CSV_COLUMNS, EXPORT_MAX_ROWS } from "@/lib/product-csv";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/report";
import { todayIn } from "@/lib/stock";

/** The filtered products as a CSV download. The cost column stays empty for roles that may not see cost. */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const rows = await prisma.product.findMany({
    where: productWhere(new URL(request.url).searchParams, member.organizationId),
    select: productSelect,
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: EXPORT_MAX_ROWS,
  });
  const lines = rows.map((row) => {
    const product = toProduct(row, member.role);
    const number = (value: string | null) => (value === null ? null : Number(value));
    return [
      product.name,
      product.sku,
      product.barcode,
      product.category?.name ?? null,
      unitOf(product.unit).label,
      number(product.costPrice),
      number(product.sellingPrice),
      number(product.minStock),
      number(product.maxStock),
      product.tracksExpiry ? "Yes" : "No",
      product.tracksSerial ? "Yes" : "No",
      product.description,
    ];
  });

  await writeAudit(member, { action: "product.export", entity: "product", summary: `Downloaded products as CSV: ${lines.length} rows` });

  return new Response(toCsv([...CSV_COLUMNS], lines), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="products_${todayIn(member.timezone)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
