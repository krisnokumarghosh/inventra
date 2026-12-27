import Image from "next/image";
import { GetStartedLink } from "@/components/home/AccountLinks";
import RevealText from "@/components/home/RevealText";
import PillLink from "@/components/ui/Pill";

export default function Hero() {
  return (
    <section id="top" className="px-10 pt-24 max-md:px-4 max-md:pt-22">
      <div className="on-dark relative flex min-h-[calc(100svh-7rem)] flex-col justify-end overflow-hidden rounded-3xl bg-forest p-12 text-white shadow-xl ring-1 ring-inset ring-white/10 max-md:p-5 max-md:pb-6">
        <Image
          src="/images/lummi/slider-3.avif"
          alt="A worker checking boxes on a pallet in a brightly lit warehouse aisle"
          fill
          preload
          sizes="100vw"
          className="animate-settle object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-tr from-forest via-forest/70 to-forest/20" />

        <div className="relative">
          <span className="mb-6 inline-flex items-center gap-2.5 shape-pill border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-bold tracking-wide text-white backdrop-blur-md max-md:mb-4">
            <span aria-hidden="true" className="size-2 rounded-full bg-yellow" />
            Multi-tenant inventory platform
          </span>
          <RevealText as="h1" delay={0.2} text="We make inventory feel *simple,* accurate, and always *under control.*" className="type-display max-w-5xl" />
          <p className="type-large mt-6 max-w-xl">Stock, purchasing, sales, and costs for every warehouse, in one connected system.</p>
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
