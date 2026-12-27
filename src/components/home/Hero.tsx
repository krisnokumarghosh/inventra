import Image from "next/image";
import { GetStartedLink } from "@/components/home/AccountLinks";
import RevealText from "@/components/home/RevealText";
import PillLink from "@/components/ui/Pill";

export default function Hero() {
  return (
    <section id="top" className="px-10 pt-24 max-md:px-4 max-md:pt-22">
      <div className="on-dark relative flex min-h-[calc(100svh-7rem)] flex-col justify-end overflow-hidden rounded-3xl bg-ink p-12 text-white max-md:p-5 max-md:pb-6">
        <Image
          src="/images/lummi/hero-warehouse.avif"
          alt="A worker moving a box with a pallet truck down a warehouse aisle"
          fill
          preload
          sizes="100vw"
          className="animate-settle object-cover"
        />
        {/* Shades the lower left, behind the words, and leaves the rest of the photo clear. */}
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-tr from-night/85 via-night/35 via-45% to-transparent to-70% max-md:bg-linear-to-t max-md:via-night/55 max-md:to-85%" />

        <div className="relative pb-4 max-md:pb-0">
          <RevealText as="h1" delay={0.2} text="Every *item,* always *in view.*" className="type-display max-w-3xl" />
          <p className="type-large mt-6 max-w-lg">Stock, purchasing, sales, and costs for every warehouse, in one connected system.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <GetStartedLink tone="yellow" />
            <PillLink href="#modules" tone="white">
              Explore the modules
            </PillLink>
          </div>
        </div>
      </div>
    </section>
  );
}
