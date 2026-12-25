import { Inter_Tight, Playfair } from "next/font/google";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

/** Only the italic is used, for the accent words in headlines. */
const playfair = Playfair({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: "italic",
  axes: ["opsz"],
});

/** Goes on <html>, in the root layout and in global-error, which replaces it. */
export const fontVariables = `${interTight.variable} ${playfair.variable}`;
