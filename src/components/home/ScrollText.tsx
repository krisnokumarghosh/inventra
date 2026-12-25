"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";

function Word({ word, at, progress }: { word: string; at: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, at, [0.2, 1]);
  return (
    <motion.span style={{ opacity }} className="motion-reduce:opacity-100!">
      {word}{" "}
    </motion.span>
  );
}

/** Paragraph whose words darken one after another as the page scrolls past it. */
export default function ScrollText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.95", "end 0.65"] });
  const words = text.split(" ");

  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => (
        <Word key={`${word}-${i}`} word={word} at={[i / words.length, (i + 1) / words.length]} progress={scrollYProgress} />
      ))}
    </p>
  );
}
