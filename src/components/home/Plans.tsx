import { Check } from "lucide-react";
import RevealText from "@/components/home/RevealText";
import ScrollText from "@/components/home/ScrollText";
import PillLink, { type PillTone } from "@/components/ui/Pill";

const PLANS: { title: string; badge?: string; tags: string[]; desc: string; link: string; tone: string; pill: PillTone }[] = [
  {
    title: "Starter",
    tags: ["1 warehouse", "Up to 10 users", "Core modules"],
    desc: "For single-warehouse teams bringing stock, purchasing, and sales into one reliable system for the first time.",
    link: "See what's included",
    tone: "bg-sand text-ink border border-line/60 shadow-xs",
    pill: "dark",
  },
  {
    title: "Growth",
    badge: "Most popular",
    tags: ["Up to 5 warehouses", "Custom roles", "Intelligence"],
    desc: "For growing distributors that need transfers, cycle counting, reorder automation, and deeper financial reporting.",
    link: "See what's included",
    tone: "bg-yellow text-on-accent shadow-md",
    pill: "white",
  },
  {
    title: "Scale",
    tags: ["Unlimited warehouses", "Approvals & audit", "Priority support"],
    desc: "For multi-warehouse operations running complex supplier, fulfillment, and valuation workflows across teams.",
    link: "Talk to sales",
    tone: "on-dark bg-green text-white shadow-md ring-1 ring-inset ring-white/10",
    pill: "yellow",
  },
];

export default function Plans() {
  return (
    <section id="plans" className="scroll-mt-20 px-10 py-28 max-md:px-4 max-md:py-16">
      <div className="grid grid-cols-12 items-end gap-x-4 gap-y-6">
        <RevealText as="h2" text="A plan for *every stage* of your operation" className="type-h2 col-span-7 max-md:col-span-12" />
        <ScrollText
          text="Start with the modules your team needs today, then add warehouses, users, and intelligence as you grow. No surprise migrations, no lost history."
          className="col-span-4 col-start-9 max-md:col-span-12 max-md:col-start-1"
        />
      </div>

      <div className="mt-14 grid grid-cols-3 gap-4 max-lg:grid-cols-1 max-md:mt-10">
        {PLANS.map((plan) => (
          <article key={plan.title} className={`flex flex-col rounded-2xl p-8 transition-[transform,box-shadow] duration-300 ease-ld hover:-translate-y-1 hover:shadow-lg max-md:p-6 ${plan.tone}`}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="type-h2">{plan.title}</h3>
              {plan.badge && (
                <span className="shrink-0 shape-pill bg-forest px-3.5 py-1.5 text-sm leading-none font-bold text-white">
                  {plan.badge}
                </span>
              )}
            </div>
            <p className="mt-5">{plan.desc}</p>
            <ul className="mt-12 mb-10 flex flex-col gap-3">
              {plan.tags.map((tag) => (
                <li key={tag} className="flex items-center gap-3 border-t border-current/20 pt-3 font-bold">
                  <Check aria-hidden="true" strokeWidth={2.5} className="size-5 shrink-0" />
                  {tag}
                </li>
              ))}
            </ul>
            <PillLink href="#demo" tone={plan.pill} className="mt-auto">
              {plan.link}
            </PillLink>
          </article>
        ))}
      </div>
    </section>
  );
}
