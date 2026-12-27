import Image from "next/image";
import { GetStartedLink, LoginLink } from "@/components/home/AccountLinks";
import RevealText from "@/components/home/RevealText";

export default function CallToAction() {
  return (
    <section id="demo" className="grid scroll-mt-20 grid-cols-2 items-center gap-x-4 gap-y-12 px-10 pt-16 pb-28 max-md:grid-cols-1 max-md:px-4 max-md:py-16">
      <div>
        <RevealText as="h2" text="Let’s put your inventory *to work*" className="type-h1 max-w-2xl" />
        <div className="mt-8 flex flex-wrap gap-3">
          <GetStartedLink tone="yellow" />
          <LoginLink tone="outline" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="relative aspect-4/5 overflow-hidden rounded-2xl ring-1 ring-line/50">
          <Image src="/images/lummi/slider-1.avif" alt="A forklift between rows of pallets" fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" />
        </div>
        <div className="relative mt-24 aspect-4/5 overflow-hidden rounded-2xl ring-1 ring-line/50 max-md:mt-12">
          <Image src="/images/lummi/slider-4.avif" alt="A labelled box on a pallet" fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}
