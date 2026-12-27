"use client";

import RevealText from "@/components/home/RevealText";
import { SlideImage, SliderControls, useSlider } from "@/components/home/Slider";
import Tilt from "@/components/ui/Tilt";

const QUOTES = [
  {
    text: "We stopped discovering stock problems *at month-end.* Inventra shows us what's running low, what's expiring, and what it actually costs, before it turns into a loss.",
    name: "Farhana Rahman",
    role: "Operations Director, Northline Supply Co.",
  },
  {
    text: "Two warehouses, *one source of truth.* Transfers, partial receipts, and FIFO valuation finally match what we count on the floor, and our auditors can follow every entry.",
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
    <section id="customers" className="grid scroll-mt-20 grid-cols-12 items-center gap-x-4 gap-y-14 overflow-hidden px-10 py-28 max-md:px-4 max-md:py-16">
      <Tilt degrees={-4} className="col-span-4 col-start-2 max-md:col-span-12 max-md:mx-auto max-md:w-64">
        <div className="relative aspect-4/5 overflow-hidden rounded-2xl ring-1 ring-line/50">
          <SlideImage slide={quote} previous={QUOTES[previous]} direction={direction} sizes="(max-width: 768px) 16rem, 33vw" />
        </div>
      </Tilt>

      <div className="col-span-6 col-start-7 max-md:col-span-12 max-md:col-start-1">
        <RevealText key={index} as="blockquote" text={`“${quote.text}”`} className="type-h3" />
        <div className="mt-10 flex items-end justify-between gap-4">
          <p aria-live="polite">
            <span className="block font-bold">{quote.name}</span>
            <span className="block text-base text-muted">{quote.role}</span>
          </p>
          <SliderControls label="testimonial" go={go} />
        </div>
      </div>
    </section>
  );
}
