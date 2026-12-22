import type { Metadata } from "next";
import { CtaBand, Faq, Pricing } from "@/landing/sections";
import { PRICING_FAQ } from "@/landing/content";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Starter, Growth, Business and Enterprise plans for telecalling teams. Monthly or yearly billing in INR.",
};

export default function PricingPage() {
  return (
    <>
      <Pricing asPage />
      <Faq items={PRICING_FAQ} title={<>Pricing <em>questions</em></>} />
      <CtaBand title={<>Not sure which plan? <em>Talk to us.</em></>} text="Tell us your team size and how your leads come in — we'll suggest the right plan." />
    </>
  );
}
