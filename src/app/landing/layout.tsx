import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import "@/landing/landing.css";
import SiteShell from "@/landing/Shell";

export const metadata: Metadata = {
  title: { default: "LeadPilot — The CRM for Indian telecalling & sales teams", template: "%s · LeadPilot" },
  description:
    "Capture leads from Facebook & Instagram ads, work them with your own call statuses, record and transcribe every call in 23 Indian languages, and never miss a follow-up.",
  openGraph: {
    title: "LeadPilot — Every lead called. Every follow-up kept.",
    description: "Meta Lead Ads, follow-ups, call recordings with AI transcripts in Indian languages, dashboards and reports — in one CRM.",
    images: ["/landing/dashboard.webp"],
  },
};

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif", display: "swap" });

/** Marketing site: separate from the CRM panel, no login needed. */
export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return <div className={serif.variable}><SiteShell>{children}</SiteShell></div>;
}
