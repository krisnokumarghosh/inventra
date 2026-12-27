import { PLAN_NAMES, PLANS } from "@/lib/billing";
import { refuse, requireEditor, writeAudit } from "@/lib/core/member";
import { sendEmail } from "@/lib/core/email";
import { getStripe } from "@/lib/core/stripe";
import { PLAN_CURRENCY, PLAN_PRICES, isUpgrade, priceText } from "@/lib/plan-price";
import { prisma } from "@/lib/prisma";

const audit = { action: "organization.plan.paid", entity: "organization" as const };
const NOT_PAID = "We could not confirm this payment. If you were charged, reload this page in a moment.";

/**
 * Called when the owner comes back from Stripe. The browser only brings the session's id:
 * Stripe is asked whether it was really paid, for what, and by which organization. Safe to call again.
 */
export async function POST(request: Request) {
  const member = await requireEditor((role) => role === "OWNER", { ...audit, summary: "Tried to confirm a plan payment" }, "Only the owner can change the plan.");
  if (member instanceof Response) return member;
  const { organizationId, userId, timezone } = member;

  const body: { sessionId?: unknown } | null = await request.json().catch(() => null);
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId : "";
  if (!/^cs_test_\w{1,250}$/.test(sessionId)) return refuse(NOT_PAID, 400);

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    const plan = PLANS.find((value) => value === session.metadata?.plan);
    const ours = session.metadata?.app === "inventra" && session.metadata.organizationId === organizationId;
    if (!ours || !plan || session.payment_status !== "paid" || session.amount_total !== PLAN_PRICES[plan] || session.currency !== PLAN_CURRENCY) {
      await writeAudit(member, { ...audit, entityId: organizationId, summary: "Could not confirm a plan payment", success: false });
      return refuse(NOT_PAID, 409);
    }
    const amount = session.amount_total;

    const payment = await prisma.$transaction(async (db) => {
      // So a reload or a second tab cannot save the same payment twice.
      await db.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR NO KEY UPDATE`;
      const saved = await db.planPayment.findUnique({ where: { stripeSessionId: sessionId } });
      if (saved) return saved;

      const current = await db.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { plan: true, trialEndsAt: true } });
      // Never downwards, if a bigger plan was paid for in the meantime.
      if (current.trialEndsAt || isUpgrade(current.plan, plan)) await db.organization.update({ where: { id: organizationId }, data: { plan, trialEndsAt: null } });
      await writeAudit(member, { ...audit, entityId: organizationId, summary: `Paid ${priceText(amount)} for the ${PLAN_NAMES[plan]} plan` }, db);
      return db.planPayment.create({ data: { organizationId, userId, plan, amount, currency: session.currency!, stripeSessionId: sessionId } });
    });

    return Response.json({ success: true, planName: PLAN_NAMES[payment.plan], emailed: await sendReceipt(payment.id, timezone) });
  } catch (error) {
    console.error("Could not confirm plan payment", error);
    return refuse(NOT_PAID, 502);
  }
}

/** Emails the payment details to the owner who paid, once. A failure leaves the upgrade in place and can be retried. */
async function sendReceipt(id: string, timezone: string) {
  // Claimed first, so two requests at once do not send two emails.
  const { count } = await prisma.planPayment.updateMany({ where: { id, emailedAt: null }, data: { emailedAt: new Date() } });
  if (count === 0) return true;

  try {
    const payment = await prisma.planPayment.findUniqueOrThrow({
      where: { id },
      include: { user: { select: { name: true, email: true } }, organization: { select: { name: true } } },
    });
    const date = new Intl.DateTimeFormat("en", { dateStyle: "long", timeStyle: "short", timeZone: timezone }).format(payment.paidAt);
    await sendEmail(
      payment.user.email,
      `Payment received: Inventra ${PLAN_NAMES[payment.plan]} plan`,
      [
        `Hello ${payment.user.name},`,
        "",
        "We received your payment. Here are the details:",
        "",
        `Organization: ${payment.organization.name}`,
        `Plan: ${PLAN_NAMES[payment.plan]} (one-time payment)`,
        `Amount: ${priceText(payment.amount)}`,
        `Date: ${date} (${timezone})`,
        `Reference: ${payment.stripeSessionId}`,
        "",
        "This was a test payment in Stripe's sandbox. No real money was charged.",
        "",
        "Inventra",
      ].join("\n"),
    );
    return true;
  } catch (error) {
    console.error("Could not send the payment email", error);
    await prisma.planPayment.update({ where: { id }, data: { emailedAt: null } });
    return false;
  }
}
