import type { Metadata } from "next";
import { Autopilot, CallsBlock, CtaBand, FeatureJump, Integrations, NextPages, PageHero, ShowcaseBlock } from "@/landing/sections";
import { R, SHOWCASES } from "@/landing/content";

export const metadata: Metadata = {
  title: "Features",
  description: "Meta Lead Ads, All Leads, custom statuses, follow-ups, call recordings with AI transcripts, WhatsApp, import, team hand-offs, dashboards, reports and roles.",
};

export default function FeaturesPage() {
  const calls = SHOWCASES.find((s) => s.id === "calls")!;
  const rest = SHOWCASES.filter((s) => s.id !== "calls");
  const before = rest.slice(0, 5), after = rest.slice(5);
  return (
    <>
      <PageHero eyebrow="Features" title={<>Everything your team needs to <em>work every lead</em></>}
        text="Twelve modules, one CRM. Every screen below is the real LeadPilot app — hover the numbered dots to see what each part does, or click a screen to zoom." />
      <FeatureJump />
      {before.map((s, i) => <ShowcaseBlock key={s.id} s={s} flip={i % 2 === 1} />)}
      <CallsBlock s={calls} />
      {after.map((s, i) => <ShowcaseBlock key={s.id} s={s} flip={i % 2 === 0} />)}
      <Autopilot />
      <Integrations />
      <NextPages items={[
        { href: R.how, label: "How it works", text: "Four steps to go live, and a lead's journey through LeadPilot." },
        { href: R.pricing, label: "Pricing", text: "Pick the plan that fits your team size." },
        { href: R.faq, label: "FAQ", text: "Languages, data, duplicates, exports and more." },
      ]} />
      <CtaBand />
    </>
  );
}
