import type { Metadata } from "next";
import { CtaBand, Faq } from "@/landing/sections";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers about Meta Lead Ads, custom statuses, call transcripts in Indian languages, recordings, access, duplicates, exports and trials.",
};

export default function FaqPage() {
  return (
    <>
      <Faq asPage />
      <CtaBand />
    </>
  );
}
