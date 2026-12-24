import RevealText from "@/components/home/RevealText";
import PlusIcon from "@/components/ui/PlusIcon";

const STEPS = [
  {
    title: "Purchase",
    desc: "Raise a requisition, compare supplier quotes, and send the purchase order.",
    result: "Purchase order",
    tone: "bg-plum text-white",
  },
  {
    title: "Receive",
    desc: "Record full or partial deliveries with batch, serial, and expiry details.",
    result: "Goods received note",
    tone: "bg-teal text-white",
  },
  {
    title: "Store & transfer",
    desc: "Put stock into bins and move it between warehouses with approval.",
    result: "Stock ledger entry",
    tone: "bg-goldenrod text-ink",
  },
  {
    title: "Sell & dispatch",
    desc: "Reserve, pick, and pack each order, with backorders for what is short.",
    result: "Dispatch and COGS",
    tone: "bg-crimson text-white",
  },
  {
    title: "Count & reconcile",
    desc: "Cycle count, review the variance, and approve the adjustment.",
    result: "Audit trail",
    tone: "bg-pumpkin text-ink",
  },
];

export default function Workflow() {
  return (
    <section id="workflow" className="px-6 py-30 max-md:px-4 max-md:py-16">
      <RevealText
        as="h2"
        text="From purchase order to dispatch, every unit accounted for."
        className="type-h2 m-0 max-w-220 font-normal"
      />

      <ol className="mt-20 mb-0 grid list-none grid-cols-5 gap-4 p-0 max-lg:grid-cols-1 max-md:mt-10">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex flex-col border border-ink">
            <div className={`flex items-center justify-between p-6 text-base font-medium ${step.tone}`}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <PlusIcon />
            </div>
            <div className="flex flex-1 flex-col gap-4 p-6">
              <h3 className="type-h4 m-0 font-normal">{step.title}</h3>
              <p className="m-0 text-[1.375rem] leading-[1.3]">{step.desc}</p>
              <p className="mt-auto mb-0 border-t border-ink pt-4 text-base font-medium text-muted uppercase">
                {step.result}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
