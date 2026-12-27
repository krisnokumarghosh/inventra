import Image from "next/image";
import { Boxes } from "lucide-react";
import { GetStartedLink } from "@/components/home/AccountLinks";
import RevealText from "@/components/home/RevealText";
import ScrollText from "@/components/home/ScrollText";
import PillLink from "@/components/ui/Pill";
import Tilt from "@/components/ui/Tilt";

/** Centred message between two leaning photos. */
export default function Businesses() {
  return (
    <section className="grid grid-cols-[1fr_minmax(0,40rem)_1fr] gap-x-6 overflow-hidden px-10 py-28 max-md:grid-cols-2 max-md:gap-y-12 max-md:px-6 max-md:py-16">
      <Tilt degrees={-8} className="relative aspect-6/7 w-full max-w-76 self-start max-md:row-start-2">
        <Image
          src="/images/lummi/article-3.avif"
          alt="Hands placing a bottle on a stocked pharmacy shelf"
          fill
          sizes="(max-width: 768px) 50vw, 20vw"
          className="rounded-2xl object-cover ring-1 ring-line/50"
        />
        <span aria-hidden="true" className="absolute -bottom-12 left-6 grid size-32 place-items-center rounded-full bg-caramel text-white shadow-lg max-md:-bottom-6 max-md:left-2 max-md:size-18">
          <Boxes strokeWidth={1.5} className="size-14 max-md:size-8" />
        </span>
      </Tilt>

      <div className="flex flex-col items-center self-center py-20 text-center max-md:col-span-2 max-md:py-0">
        <RevealText as="h2" text="Built for the *businesses* that keep the world supplied" className="type-h2" />
        <ScrollText
          text="Whether you run one shop or five distribution centres, Inventra adapts to how your team actually works, with tenant isolation, role-based access, and approvals built in from day one."
          className="mt-6"
        />
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <GetStartedLink tone="caramel" />
          <PillLink href="#roles" tone="outline">
            See the roles
          </PillLink>
        </div>
      </div>

      <Tilt degrees={7} delay={0.15} className="relative aspect-3/4 w-full max-w-76 self-end justify-self-end max-md:row-start-2">
        <Image
          src="/images/lummi/slider-2.avif"
          alt="A warehouse worker holding a barcode scanner"
          fill
          sizes="(max-width: 768px) 50vw, 20vw"
          className="rounded-2xl object-cover ring-1 ring-line/50"
        />
      </Tilt>
    </section>
  );
}
