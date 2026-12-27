import { GetStartedLink } from "@/components/home/AccountLinks";
import RevealText from "@/components/home/RevealText";
import ScrollText from "@/components/home/ScrollText";
import PillLink from "@/components/ui/Pill";

const ROLES = [
  { role: "Inventory manager", does: "Manages products, stock levels, adjustments, and reorder suggestions." },
  { role: "Warehouse manager", does: "Runs bins, receiving, transfers, picking, and dispatch." },
  { role: "Procurement officer", does: "Handles suppliers, requisitions, quotations, and purchase orders." },
  { role: "Sales manager", does: "Takes sales orders, reserves stock, and tracks fulfillment." },
  { role: "Finance officer", does: "Reviews FIFO and weighted average cost, COGS, payables, and profit." },
  { role: "Viewer / auditor", does: "Reads records and audit history without changing anything." },
];

/** Green panel: the message on the left, one see-through card per role on the right. */
export default function Roles() {
  return (
    <section id="roles" className="scroll-mt-20 px-10 max-md:px-4">
      <div className="on-dark grid grid-cols-12 gap-x-4 gap-y-12 rounded-3xl bg-green p-16 text-white ring-1 ring-inset ring-white/10 max-lg:p-10 max-md:p-5 max-md:py-10">
        <div className="col-span-5 self-start max-lg:col-span-12 lg:sticky lg:top-28">
          <RevealText as="h2" text="The right access for *every role*" className="type-h2" />
          <ScrollText text="Everyone sees what they need to do their job, and nothing they should not." className="mt-5 max-w-md" />
          <div className="mt-8 flex flex-wrap gap-3">
            <GetStartedLink tone="yellow" />
            <PillLink href="#plans" tone="white">
              Compare plans
            </PillLink>
          </div>
        </div>

        <ol className="col-span-6 col-start-7 grid grid-cols-2 gap-4 max-lg:col-span-12 max-lg:col-start-1 max-md:grid-cols-1">
          {ROLES.map(({ role, does }, i) => (
            <li key={role} className="flex min-h-68 flex-col justify-between gap-8 rounded-xl border border-white/12 bg-white/14 p-6 backdrop-blur-xs transition-colors duration-300 hover:bg-white/22 max-md:min-h-0 max-md:p-5">
              <span aria-hidden="true" className="type-h3 self-end">
                0{i + 1}
              </span>
              <div>
                <h3 className="type-h4">{role}</h3>
                <p className="mt-2 text-base">{does}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
