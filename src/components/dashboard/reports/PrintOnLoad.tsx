"use client";

import { useEffect } from "react";

/** The print view opens in its own tab. It asks for the print dialog once the table is on screen, so "Save as PDF" can be chosen there. */
export default function PrintOnLoad() {
  useEffect(() => {
    const timer = window.setTimeout(() => window.print(), 300);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
