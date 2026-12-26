import { SIGNED_OUT, getApiMember, refuse, writeAudit } from "@/lib/core/member";
import { loadReport } from "@/lib/core/reports";
import { findMenuItem } from "@/lib/dashboard-menu";
import { CSV_HEADERS, EXPORT_LIMIT, REPORT_KINDS, REPORT_LABELS, csvFileName, csvRows, readRange, toCsv } from "@/lib/report";
import { todayIn } from "@/lib/stock";

/**
 * GET /api/reports?type=stock|purchase-orders|sales-orders
 *   &from=YYYY-MM-DD&to=YYYY-MM-DD (purchase orders and sales orders)
 *   &page=N, or &all=1 for every row up to the export limit
 *   &format=csv for a download (audited)
 */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const params = new URL(request.url).searchParams;
  const csv = params.get("format") === "csv";
  const kind = REPORT_KINDS.find((value) => value === params.get("type"));

  if (!findMenuItem("reports")?.roles.includes(member.role)) {
    // A refused download is still recorded, like any other refused attempt.
    if (csv) await writeAudit(member, { action: "report.export", entity: "report", summary: `Tried to download a report as CSV (${params.get("type") ?? "no report"})`, success: false });
    return refuse("Your role cannot open reports.", 403);
  }
  if (!kind) return refuse("Choose a report: stock, purchase orders or sales orders.", 400);

  const range = readRange(params.get("from"), params.get("to"), todayIn(member.timezone));
  if ("error" in range) return refuse(range.error, 400);

  if (csv) {
    const result = await loadReport(member, kind, range, { page: null, all: true });
    const rows = csvRows(result);
    const period = kind === "stock" ? "" : `, ${range.from} to ${range.to}`;
    const capped = result.capped ? `, capped at ${EXPORT_LIMIT} of ${result.total}` : "";
    await writeAudit(member, { action: "report.export", entity: "report", summary: `Downloaded ${REPORT_LABELS[kind]} as CSV: ${rows.length} rows${period}${capped}` });

    return new Response(toCsv(CSV_HEADERS[kind], rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${csvFileName(kind, kind === "stock" ? null : range, todayIn(member.timezone))}"`,
        "Cache-Control": "no-store",
        ...(result.capped && { "X-Export-Capped": "true" }),
      },
    });
  }

  return Response.json(await loadReport(member, kind, range, { page: params.get("page"), all: params.get("all") === "1" }));
}
