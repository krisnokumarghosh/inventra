import { PLAN_NAMES, PLANS } from "@/lib/billing";
import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { getStripe } from "@/lib/core/stripe";
import { dashboardPath } from "@/lib/dashboard-menu";
import { PLAN_CURRENCY, PLAN_PRICES, isUpgrade } from "@/lib/plan-price";

const audit = { action: "organization.plan.checkout", entity: "organization" as const };

/** Starts a one-time payment on Stripe's own page. The price comes from the server, never from the browser. */
export async function POST(request: Request) {
  const member = await requireEditor((role) => role === "OWNER", { ...audit, summary: "Tried to pay for a plan" }, "Only the owner can change the plan.");
  if (member instanceof Response) return member;

  const body: { plan?: unknown } | null = await request.json().catch(() => null);
  const plan = PLANS.find((value) => value === body?.plan);
  if (!plan || !isUpgrade(member.onTrial ? "STARTER" : member.plan, plan)) return refuse("Choose a bigger plan than your current one.", 400);

  const base = process.env.NEXT_PUBLIC_BASE_URL;
  const page = `${base}${dashboardPath("OWNER", "billing")}`;
  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: [{ quantity: 1, price_data: { currency: PLAN_CURRENCY, unit_amount: PLAN_PRICES[plan], product_data: { name: `Inventra ${PLAN_NAMES[plan]} plan` } } }],
      // Tells this app's payments apart from others in the same Stripe account, and ties them to the organization.
      metadata: { app: "inventra", organizationId: member.organizationId, plan },
      success_url: `${page}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: page,
    });
    if (!session.url) throw new Error("Stripe gave no checkout address");

    await writeAudit(member, { ...audit, entityId: member.organizationId, summary: `Started payment for the ${PLAN_NAMES[plan]} plan` });
    return Response.json({ success: true, url: session.url });
  } catch (error) {
    console.error("Could not start checkout", error);
    return refuse("We could not open the payment page. Please try again.", 502);
  }
}
