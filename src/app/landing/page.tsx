import { CtaBand, Features, Hero, Industries, NextPages, Overview, Proof, Tour, Why } from "@/landing/sections";
import { R } from "@/landing/content";

/** Home: the story in short — hero, why, modules, a quick tour, who it's for. */
export default function HomePage() {
  return (
    <>
      <Hero />
      <Proof />
      <Overview />
      <Features />
      <Tour />
      <Industries />
      <Why />
      <NextPages items={[
        { href: R.features, label: "All features", text: "Every module explained with real screens and what each part does." },
        { href: R.how, label: "How it works", text: "Set-up in four steps and a lead's journey from form to site visit." },
        { href: R.pricing, label: "Pricing", text: "Four plans, monthly or yearly, with a full feature comparison." },
      ]} />
      <CtaBand />
    </>
  );
}
