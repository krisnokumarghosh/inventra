"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@heroui/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { EASE_LD } from "@/lib/styles";

export function useSlider(length: number) {
  const [state, setState] = useState({ index: 0, previous: 0, direction: 1 });
  const go = (direction: 1 | -1) =>
    setState(({ index }) => ({
      index: (index + direction + length) % length,
      previous: index,
      direction,
    }));
  return { ...state, go };
}

type Slide = { image: string; alt: string };

/** The incoming photo wipes across the outgoing one while settling from 108%. */
export function SlideImage({
  slide,
  previous,
  direction,
  sizes,
}: {
  slide: Slide;
  previous: Slide;
  direction: number;
  sizes: string;
}) {
  const image = "object-cover grayscale";
  return (
    <>
      <Image src={previous.image} alt="" fill sizes={sizes} className={image} />
      <motion.div
        key={slide.image}
        className="absolute inset-0 motion-reduce:transform-none! motion-reduce:[clip-path:none]!"
        initial={{
          clipPath: direction > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)",
          scale: 1.08,
        }}
        animate={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
        transition={{ duration: 1, ease: EASE_LD }}
      >
        <Image src={slide.image} alt={slide.alt} fill sizes={sizes} className={image} />
      </motion.div>
    </>
  );
}

const arrowClass =
  "grid size-8 min-w-0 place-items-center rounded-none border-0 bg-ink p-0 text-white transition-colors duration-300 hover:bg-teal data-[hovered=true]:bg-teal";

export function SliderControls({ label, go }: { label: string; go: (direction: 1 | -1) => void }) {
  return (
    <div className="flex gap-2">
      <Button variant="ghost" aria-label={`Previous ${label}`} onPress={() => go(-1)} className={arrowClass}>
        <ArrowLeft aria-hidden="true" />
      </Button>
      <Button variant="ghost" aria-label={`Next ${label}`} onPress={() => go(1)} className={arrowClass}>
        <ArrowRight aria-hidden="true" />
      </Button>
    </div>
  );
}
