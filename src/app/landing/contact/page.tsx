import type { Metadata } from "next";
import { Start } from "@/landing/sections";

export const metadata: Metadata = {
  title: "Get started",
  description: "Open the LeadPilot live demo or request a setup for your team.",
};

export default function ContactPage() {
  return <Start asPage />;
}
