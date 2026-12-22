import type { Metadata } from "next";
import { CtaBand, How, Journey, NextPages, PageHero, RoleViews } from "@/landing/sections";
import { R } from "@/landing/content";

export const metadata: Metadata = {
  title: "How it works",
  description: "Connect Meta Lead Ads or import Excel, set your statuses and fields, let your team work the queue, and track everything on the dashboard.",
};

export default function HowPage() {
  return (
    <>
      <PageHero eyebrow="How it works" title={<>From sign-up to your team calling — <em>in a day</em></>}
        text="Connect your lead sources, shape LeadPilot to your business, and your team starts working leads the same day." />
      <How />
      <Journey />
      <RoleViews />
      <NextPages items={[
        { href: R.features, label: "See every feature", text: "Real screens of each module, explained." },
        { href: R.pricing, label: "Pricing", text: "Four plans, monthly or yearly." },
        { href: R.contact, label: "Get set up", text: "We set up your statuses, fields and Meta forms." },
      ]} />
      <CtaBand />
    </>
  );
}
