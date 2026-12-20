"use client";

import { useSyncExternalStore } from "react";

/** Email templates shared by single and bulk email. Built-in ones plus the company's own (demo: localStorage). */
export type EmailTemplate = { name: string; subject: string; body: string; files: string[]; custom?: boolean };

export const BUILTIN_TEMPLATES: EmailTemplate[] = [
  { name: "Brochure", subject: "Skyline Heights – brochure & floor plans", body: "Namaste {name} ji,\n\nThank you for your interest in Skyline Heights. Please find the brochure and 2BHK floor plans attached.\n\nI'll be happy to answer any questions.\n\nRegards,\n{agent}\nAcme Realty", files: ["Skyline_Brochure.pdf", "2BHK_Floor_Plan.pdf"] },
  { name: "Site visit confirmation", subject: "Your site visit is confirmed", body: "Dear {name},\n\nYour site visit to Skyline Heights is confirmed for Saturday, 11:00 AM.\nLocation: Andheri East.\n\nSee you there!\n{agent}", files: ["Site_Location.pdf"] },
  { name: "Missed your call", subject: "Sorry we missed you", body: "Hi {name},\n\nWe tried to reach you about your enquiry. Please reply with a good time to connect.\n\nThanks,\n{agent}", files: [] },
  { name: "Thank you after visit", subject: "Thank you for visiting Skyline Heights", body: "Dear {name},\n\nThank you for visiting us today. It was great meeting you and your family. Do share any questions.\n\nWarm regards,\n{agent}", files: [] },
  { name: "New offer", subject: "{name}, a special offer for you this month", body: "Hi {name},\n\nThis month we have a special offer on 2 & 3 BHK homes at Skyline Heights. Reply to this email and I'll share the details.\n\nRegards,\n{agent}", files: [] },
];

const KEY = "lp_email_templates_v1";
const listeners = new Set<() => void>();
let cache: EmailTemplate[] | null = null;
const read = (): EmailTemplate[] => {
  if (cache) return cache;
  if (typeof window === "undefined") return BUILTIN_TEMPLATES;
  try { cache = [...BUILTIN_TEMPLATES, ...(JSON.parse(localStorage.getItem(KEY) ?? "[]") as EmailTemplate[])]; } catch { cache = BUILTIN_TEMPLATES; }
  return cache;
};
export function saveCustomTemplate(t: EmailTemplate) {
  const custom = read().filter((x) => x.custom && x.name !== t.name);
  const next = [...custom, { ...t, custom: true }];
  localStorage.setItem(KEY, JSON.stringify(next));
  cache = [...BUILTIN_TEMPLATES, ...next];
  listeners.forEach((l) => l());
}
export function useEmailTemplates(): EmailTemplate[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => BUILTIN_TEMPLATES);
}
/** Fill {name} (customer's first name) and {agent} in a template. */
export const fillTemplate = (s: string, name: string, agent: string) => s.replaceAll("{name}", name.split(" ")[0] || "there").replaceAll("{agent}", agent);
