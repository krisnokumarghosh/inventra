"use client";

import CornerReveal from "@/components/home/CornerReveal";
import RevealText from "@/components/home/RevealText";
import { SlideImage, SliderControls, useSlider } from "@/components/home/Slider";
import PlusIcon from "@/components/ui/PlusIcon";

const QUOTES = [
  {
    text: "We stopped discovering stock problems at month-end. Inventra shows us what's running low, what's expiring, and what it actually costs, before it turns into a loss.",
    name: "Farhana Rahman",
    role: "Operations Director, Northline Supply Co.",
  },
  {
    text: "Two warehouses, one source of truth. Transfers, partial receipts, and FIFO valuation finally match what we count on the floor, and our auditors can follow every entry.",
    name: "Imran Hossain",
    role: "Finance Lead, Harbor & Co. Distributors",
  },
].map((quote, i) => ({
  ...quote,
  image: `/images/lummi/testimonial-${i + 1}.avif`,
  alt: `Portrait of ${quote.name}`,
}));

export default function Testimonials() {
  const { index, previous, direction, go } = useSlider(QUOTES.length);
  const quote = QUOTES[index];

  return (
    <section id="customers" className="grid grid-cols-2 gap-4 px-6 py-20 max-md:grid-cols-1 max-md:px-4 max-md:py-12">
      <div className="relative flex aspect-square flex-col justify-between gap-8 px-8 py-12 max-md:aspect-auto max-md:px-6 max-md:py-10">
        <PlusIcon className="absolute top-0 left-0 size-3" />
        <PlusIcon className="absolute top-0 right-0 size-3" />
        <PlusIcon className="absolute bottom-0 left-0 size-3" />
        <PlusIcon className="absolute right-0 bottom-0 size-3" />

        <RevealText key={index} as="blockquote" text={`“${quote.text}”`} className="type-h3 m-0" />

        <div className="flex items-end justify-between gap-4">
          <p className="m-0 text-[1.125rem] leading-[1.2]" aria-live="polite">
            <span className="block font-medium">{quote.name}</span>
            <span className="block text-muted">{quote.role}</span>
          </p>
          <SliderControls label="testimonial" go={go} />
        </div>
      </div>

      <CornerReveal className="bg-ink" cornerClass="bg-pumpkin">
        <SlideImage
          slide={quote}
          previous={QUOTES[previous]}
          direction={direction}
          sizes="(max-width: 768px) 100vw, 50vw"
        />
      </CornerReveal>
    </section>
  );
}
