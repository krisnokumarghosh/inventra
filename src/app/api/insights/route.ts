import { getInsight } from "@/lib/core/insights";
import { SIGNED_OUT, getApiMember, refuse, writeAudit } from "@/lib/core/member";
import { findMenuItem } from "@/lib/dashboard-menu";
import { INSIGHT_TABS, TAB_INFO, canSeeActivity } from "@/lib/insights";
import { toCsv } from "@/lib/report";
import { todayIn } from "@/lib/stock";

/** GET /api/insights?tab=…&q=&days=&show=&sort=&dir=&page=, with &format=csv for a download (audited). Read only. */
export async function GET(request: Request) {
  const member = await getApiMember();
  if (!member) return refuse(SIGNED_OUT, 401);

  const params = new URL(request.url).searchParams;
  const csv = params.get("format") === "csv";
  const tab = INSIGHT_TABS.find((value) => value === params.get("tab")) ?? "movement";
  const allowed = findMenuItem("insights")?.roles.includes(member.role) && (tab !== "activity" || canSeeActivity(member.role));

  if (!allowed) {
    // Refused downloads and looks at other people's activity are recorded.
    if (csv || tab === "activity") {
      await writeAudit(member, { action: "report.export", entity: "report", summary: `Tried to ${csv ? "download" : "open"} the insights: ${TAB_INFO[tab].label}`, success: false });
    }
    return refuse("Your role cannot see these insights.", 403);
  }

  const result = await getInsight(member, tab, params, csv);
  if (!csv) return Response.json(result);

  const rows = result.rows.map((row) => result.columns.map(({ key }) => row[key] ?? null));
  const header = result.columns.map(({ label, kind }) => (kind === "percent" ? `${label} (%)` : label));
  const today = todayIn(member.timezone);
  // The filters and the time are in the audit entry and the file name, so the file holds only the table.
  const filters = ["days", "show", "q"].flatMap((key) => (params.get(key) ? [`${key}: ${params.get(key)!.slice(0, 100)}`] : [])).join(", ");
  await writeAudit(member, { action: "report.export", entity: "report", summary: `Downloaded ${TAB_INFO[tab].label} as CSV: ${rows.length} rows${filters && ` (${filters})`}` });

  return new Response(toCsv(header, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="insights-${tab}_${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
