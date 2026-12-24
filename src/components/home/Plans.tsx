import { Link } from "@heroui/react";
import { PlanArt } from "@/components/home/art/PlanArt";
import RevealText from "@/components/home/RevealText";
import PlusBox from "@/components/ui/PlusBox";
import { actionClass } from "@/lib/styles";

const PLANS = [
  {
    kind: "starter" as const,
    tone: "bg-teal-100",
    tags: ["1 warehouse", "Up to 10 users", "Core modules"],
    title: "Starter",
    desc: "For single-warehouse teams bringing stock, purchasing, and sales into one reliable system for the first time.",
    link: "See what's included",
  },
  {
    kind: "growth" as const,
    tone: "bg-plum-100",
    tags: ["Up to 5 warehouses", "Custom roles", "Intelligence"],
    title: "Growth",
    desc: "For growing distributors that need transfers, cycle counting, reorder automation, and deeper financial reporting.",
    link: "See what's included",
  },
  {
    kind: "scale" as const,
    tone: "bg-pumpkin-100",
    tags: ["Unlimited warehouses", "Approvals & audit", "Priority support"],
    title: "Scale",
    desc: "For multi-warehouse operations running complex supplier, fulfillment, and valuation workflows across teams.",
    link: "Talk to sales",
  },
];

export default function Plans() {
  return (
    <section id="plans" className="px-6 py-30 max-md:px-4 max-md:py-16">
      <div className="grid grid-cols-12 items-start gap-x-4 gap-y-6">
        <RevealText
          as="h2"
          text="A plan for every stage of your operation."
          className="type-h2 col-span-5 m-0 font-normal max-md:col-span-12"
        />
        <RevealText
          text="Start with the modules your team needs today, then add warehouses, users, and intelligence as you grow. No surprise migrations, no lost history."
          className="type-large col-span-5 col-start-8 m-0 max-md:col-span-12 max-md:col-start-1"
        />
      </div>

      <div className="mt-20 grid grid-cols-3 gap-4 max-md:mt-10 max-md:grid-cols-1">
        {PLANS.map((plan) => (
          <article key={plan.title} className="group flex flex-col">
            <div className="relative aspect-square overflow-hidden">
              <div className="size-full transition-transform duration-1000 ease-ld group-hover:scale-105 [&>svg]:size-full">
                <PlanArt kind={plan.kind} />
              </div>
              <ul className="absolute inset-x-6 top-6 m-0 flex list-none flex-wrap gap-2 p-0">
                {plan.tags.map((tag) => (
                  <li key={tag} className="border border-ink bg-white p-3 text-base leading-none font-medium uppercase">
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
            <div className={`flex flex-1 flex-col gap-6 p-8 max-md:p-6 ${plan.tone}`}>
              <h3 className="type-h3 m-0 font-normal">{plan.title}</h3>
              <p className="type-large m-0">{plan.desc}</p>
              <Link href="#demo" className={`${actionClass} mt-auto text-ink hover:text-ink`}>
                <PlusBox className="bg-ink text-white" />
                {plan.link}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
