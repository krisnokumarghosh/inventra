"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { EASE_OUT } from "@/lib/styles";

/** Slides its content up and leaves it leaning by `degrees` once it scrolls into view. */
export default function Tilt({
  degrees,
  delay = 0,
  className,
  children,
}: {
  degrees: number;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      initial={{ y: 60, rotate: 0 }}
      whileInView={{ y: 0, rotate: degrees }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 1.1, ease: EASE_OUT, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
