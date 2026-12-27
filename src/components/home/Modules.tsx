import Image from "next/image";
import RevealText from "@/components/home/RevealText";
import ScrollText from "@/components/home/ScrollText";
import Seal from "@/components/home/Seal";
import PillLink, { type PillTone } from "@/components/ui/Pill";

const MODULES: { name: string; title: string; desc: string; link: string; image: string; alt: string; nameClass: string; pill: PillTone }[] = [
  {
    name: "Procurement",
    title: "Buy smarter, receive faster, and stop chasing purchase orders.",
    desc: "Compare supplier quotes, issue purchase orders, receive partially or fully with GRN, and keep outstanding payables and supplier performance side by side.",
    link: "Explore procurement",
    image: "/images/lummi/breakout.avif",
    alt: "A packing desk with labelled boxes, a scanner and a checklist",
    nameClass: "text-green",
    pill: "yellow",
  },
  {
    name: "Fulfillment",
    title: "Promise confidently. Reserve, pick, and dispatch without overselling.",
    desc: "Reserve stock safely under concurrency, handle partial fulfillment and backorders, and block expired batches before they ever leave the warehouse.",
    link: "Explore fulfillment",
    image: "/images/lummi/slider-4.avif",
    alt: "A barcode label on a cardboard box ready to ship",
    nameClass: "text-lime-700",
    pill: "lime",
  },
  {
    name: "Warehouses",
    title: "Run every warehouse, bin, and transfer from one clear view.",
    desc: "Request, approve, dispatch, and receive inter-warehouse transfers, including partial receipts and discrepancy handling, plus cycle counts and variance adjustments.",
    link: "Explore warehouses",
    image: "/images/lummi/slider-1.avif",
    alt: "A forklift moving between pallets in a large warehouse",
    nameClass: "text-caramel-700",
    pill: "caramel",
  },
  {
    name: "Finance",
    title: "Costs and margins you can defend, down to the last unit.",
    desc: "Maintain FIFO cost layers and recalculate WAC after every receipt. See real COGS, gross profit, holding costs, and inventory valuation by product and warehouse.",
    link: "Explore finance",
    image: "/images/lummi/article-2.avif",
    alt: "A finance officer reviewing figures on a laptop",
    nameClass: "text-ink",
    pill: "dark",
  },
];

/** Photo cards, each with a white text card set into its lower corner. */
export default function Modules() {
  return (
    <section id="modules" className="scroll-mt-20 px-10 py-28 max-md:px-4 max-md:py-16">
      <RevealText as="h2" text="One system for *all your stock*" className="type-h2 max-w-4xl" />
      <ScrollText
        text="Four connected modules cover the whole journey, from the first supplier quote to the profit on the last unit sold."
        className="mt-5 max-w-2xl"
      />

      <div className="relative mt-14 grid grid-cols-2 gap-4 max-md:mt-10 max-md:grid-cols-1">
        <Seal className="absolute top-0 left-1/2 z-1 -translate-x-1/2 -translate-y-1/2 max-md:hidden" />
        {MODULES.map((module) => (
          <article key={module.name} className="group relative flex min-h-180 items-end overflow-hidden rounded-2xl bg-sand p-10 ring-1 ring-line/50 max-md:min-h-150 max-md:p-4">
            <Image
              src={module.image}
              alt={module.alt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover transition-transform duration-1000 ease-ld group-hover:scale-105"
            />
            <div className="relative w-full max-w-114 rounded-2xl border border-line/70 bg-surface/95 p-6 shadow-lg backdrop-blur-md transition-colors duration-300 max-md:p-5">
              <h3 className={`text-[1.75rem] leading-none font-black tracking-tight uppercase ${module.nameClass}`}>{module.name}</h3>
              <p className="type-h4 mt-4">{module.title}</p>
              <p className="mt-3 text-base">{module.desc}</p>
              <PillLink href="#demo" tone={module.pill} className="mt-5">
                {module.link}
              </PillLink>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
