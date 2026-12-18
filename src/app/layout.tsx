import type { Metadata } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HireRight Tech",
  description:
    "HireRight calls your SDE applicants in English, Hindi or Hinglish, asks questions drawn from their CV, and hands HR a scored report to shortlist from. Built on CallKaro AI.",
  openGraph: {
    title: "HireRight Tech",
    description:
      "First-round SDE screening calls in English, Hindi and Hinglish, with a structured report for HR.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${instrument.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
