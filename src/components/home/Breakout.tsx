"use client";

import Image from "next/image";
import { useRef } from "react";
import { Link } from "@heroui/react";
import { motion, useScroll, useTransform } from "motion/react";
import RevealText from "@/components/home/RevealText";
import PlusBox from "@/components/ui/PlusBox";
import { actionClass } from "@/lib/styles";

/** Full-screen band that stays pinned and fades while the modules slide over it. */
export default function Breakout() {
  const spacer = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: spacer, offset: ["start end", "start start"] });
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0]);

  return (
    <>
      <section className="sticky top-0 flex min-h-svh items-center overflow-hidden bg-ink py-24 text-white">
        <div className="absolute inset-0">
          <Image
            src="/images/lummi/breakout.avif"
            alt="Warehouse aisle lined with stocked pallets"
            fill
            sizes="100vw"
            className="object-cover grayscale"
          />
        </div>
        <div className="absolute inset-0 bg-ink/60" aria-hidden="true" />

        <motion.div
          style={{ opacity }}
          className="relative grid w-full grid-cols-12 items-start gap-x-4 gap-y-6 px-6 max-md:px-4"
        >
          <RevealText
            as="h2"
            text="Built for the businesses that keep the world supplied."
            className="type-h2 col-span-5 m-0 font-normal max-md:col-span-12"
          />
          <div className="col-span-5 col-start-8 max-md:col-span-12 max-md:col-start-1">
            <RevealText
              delay={0.2}
              text="Whether you run one shop or five distribution centres, Inventra adapts to how your team actually works, with tenant isolation, role-based access, and approvals built in from day one."
              className="type-h4 m-0"
            />
            <Link href="#modules" className={`${actionClass} mt-8 text-white hover:text-white`}>
              <PlusBox className="bg-white text-ink" />
              For your business
            </Link>
          </div>
        </motion.div>
      </section>
      <div ref={spacer} aria-hidden="true" />
    </>
  );
}
