import { Onest, Source_Serif_4 } from "next/font/google";

// Self-hosted at build time: no request to Google from the visitor's browser (GDPR).
export const serif = Source_Serif_4({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: "variable",
  axes: ["opsz"],
  display: "swap",
  variable: "--font-serif",
});

export const sans = Onest({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: "variable",
  display: "swap",
  variable: "--font-sans",
});
