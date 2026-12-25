"use client";

import { useSyncExternalStore } from "react";
import { CLIENTS } from "./data";

/* ---------------------------------------------------------------------------
 * What a client (tenant) can use. Super Admin picks it per client on the
 * Add / Edit client page; the client's sidebar only shows what is on.
 * ------------------------------------------------------------------------- */

export type Plan = "Starter" | "Growth" | "Enterprise" | "Custom";
export const PLANS: Plan[] = ["Starter", "Growth", "Enterprise", "Custom"];

export interface AccessItem {
  id: string;
  label: string;
  desc: string;
  /** the client page it opens (hidden in the client's menu when off) */
  href?: string;
  /** settings page where the client adds their own API for it: on and off together with the feature */
  setup?: string;
  /** always on, can't be turned off */
  locked?: boolean;
  /** lowest plan that includes it */
  plan: Exclude<Plan, "Custom">;
}
export interface AccessGroup { title: string; items: AccessItem[] }

export const ACCESS: AccessGroup[] = [
  {
    title: "Daily work",
    items: [
      { id: "dashboard", label: "Dashboard", desc: "Today's numbers, follow-ups and team progress", href: "/dashboard", locked: true, plan: "Starter" },
      { id: "followups", label: "Follow-ups", desc: "Call-back reminders for every lead", href: "/follow-ups", plan: "Starter" },
      { id: "overdue", label: "Overdue leads", desc: "Leads whose follow-up time has passed", href: "/overdue", plan: "Starter" },
      { id: "whatsapp", label: "WhatsApp inbox", desc: "Chat with leads. Client adds their own WhatsApp API", href: "/whatsapp", setup: "/setup/whatsapp", plan: "Growth" },
    ],
  },
  {
    title: "Leads",
    items: [
      { id: "leads", label: "All leads", desc: "Lead table, update status, remarks, assign", href: "/leads", locked: true, plan: "Starter" },
      { id: "campaigns", label: "Campaigns", desc: "Group leads by ad / project", href: "/campaigns", plan: "Starter" },
      { id: "import", label: "Import leads", desc: "Upload Excel / CSV files", href: "/import", plan: "Starter" },
      { id: "export", label: "Export leads", desc: "Download leads to Excel", plan: "Growth" },
      { id: "reassign", label: "Re-assign leads", desc: "Move leads between telecallers in bulk", href: "/leads/reassign", plan: "Growth" },
      { id: "transfer", label: "Lead transfer", desc: "Move leads from one campaign to another", href: "/transfer", plan: "Growth" },
      { id: "duplicates", label: "Duplicate leads", desc: "Find and merge the same number twice", href: "/duplicates", plan: "Growth" },
    ],
  },
  {
    title: "Calls & email",
    items: [
      { id: "calls", label: "Call logs & recordings", desc: "Every call with its recording", href: "/calls", plan: "Starter" },
      { id: "recording", label: "Call recording", desc: "Save call audio from the phone app", plan: "Starter" },
      { id: "transcription", label: "AI transcription", desc: "Call audio turned into text. Client adds their own Sarvam API key", setup: "/setup/keys", plan: "Growth" },
      { id: "uploads", label: "Upload recordings", desc: "Upload audio files and match them by number", href: "/uploads", plan: "Growth" },
      { id: "email", label: "Email", desc: "Send and read email from Gmail / Outlook / company ID. Client adds their own email API", href: "/email", setup: "/setup/email-api", plan: "Growth" },
    ],
  },
  {
    title: "Team & reports",
    items: [
      { id: "reports", label: "Reports", desc: "Team, status and campaign reports", href: "/reports", plan: "Starter" },
      { id: "users", label: "Users", desc: "Add telecallers and team leaders", href: "/users", locked: true, plan: "Starter" },
      { id: "hierarchy", label: "Team hierarchy", desc: "Who reports to whom", href: "/hierarchy", plan: "Growth" },
      { id: "branches", label: "Branches (multi-branch)", desc: "Separate teams for each office", href: "/branches", locked: true, plan: "Starter" },
    ],
  },
  {
    title: "Settings",
    items: [
      { id: "statuses", label: "Call statuses", desc: "Make their own statuses and tabs", href: "/setup/statuses", plan: "Starter" },
      { id: "fields", label: "Customer fields", desc: "Make their own fields and sections", href: "/setup/fields", plan: "Starter" },
      { id: "meta", label: "Meta Lead Ads", desc: "Facebook / Instagram leads come in live. Client adds their own Meta app", href: "/setup/lead-sources", setup: "/setup/meta-app", plan: "Starter" },
      { id: "roles", label: "Roles & permissions", desc: "Custom roles beyond Admin / TL / Telecaller", href: "/setup/roles", plan: "Growth" },
      { id: "email-settings", label: "Email settings", desc: "Connect Gmail, Outlook or company mail", href: "/setup/email", plan: "Growth" },
      { id: "calling", label: "Calling settings", desc: "How calls are made and saved", href: "/setup/calling", plan: "Growth" },
      { id: "provider", label: "Connect calling provider", desc: "Exotel, Knowlarity and similar", href: "/setup/calling/connect", plan: "Enterprise" },
      { id: "transcription-settings", label: "Transcription settings", desc: "Languages and auto-transcribe rules", href: "/setup/transcription", plan: "Growth" },
    ],
  },
  {
    title: "Help",
    items: [
      { id: "support", label: "Support tickets", desc: "Raise a problem to LeadPilot support", href: "/support", locked: true, plan: "Starter" },
    ],
  },
];
export const ACCESS_ITEMS = ACCESS.flatMap((g) => g.items);

const RANK = { Starter: 0, Growth: 1, Enterprise: 2 } as const;
/** everything that comes with a plan */
export function planAccess(plan: Plan): string[] {
  const r = plan === "Custom" ? 2 : RANK[plan];
  return ACCESS_ITEMS.filter((a) => RANK[a.plan] <= r).map((a) => a.id);
}

export interface Limits {
  seats: number;
  branches: number;
  keepDays: number;
}
export const PLAN_LIMITS: Record<Plan, Limits> = {
  Starter: { seats: 10, branches: 1, keepDays: 90 },
  Growth: { seats: 50, branches: 1, keepDays: 180 },
  Enterprise: { seats: 250, branches: 20, keepDays: 365 },
  Custom: { seats: 50, branches: 3, keepDays: 180 },
};

export interface Client {
  id: string;
  name: string;
  industry: string;
  gstin: string;
  city: string;
  region: string;
  admin: { name: string; email: string; mobile: string };
  plan: Plan;
  limits: Limits;
  access: string[];
  trialDays: number;
  /** list columns */
  users: string; leads: string; calls: string; health: number; active: string; status: string;
  /** status before the panel was switched off (a trial goes on as a trial) */
  statusBefore?: string;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
/** sample admins of the demo clients */
const ADMINS = ["Rahul Kapoor", "Neha Joshi", "Imran Shaikh", "Kavita Rao", "Suresh Menon", "Divya Nair", "Arun Pillai", "Meena Iyer"];
const SEED: Client[] = CLIENTS.map((c, i) => {
  const plan = c.plan as Plan;
  return {
    ...c, id: slug(c.name), plan, industry: /Realty|Interiors|Nest/.test(c.name) ? "Real estate" : /Education/.test(c.name) ? "Education" : /Insurance/.test(c.name) ? "Insurance" : /Loans/.test(c.name) ? "Loans" : "Other",
    gstin: "", city: "", region: "India – Mumbai", trialDays: 0,
    admin: c.name === "Acme Realty Pvt Ltd" ? { name: "Rahul Kapoor", email: "admin@acmerealty.in", mobile: "" } : { name: ADMINS[i % ADMINS.length], email: `admin@${slug(c.name)}.example`, mobile: "" },
    limits: { ...PLAN_LIMITS[plan], seats: Number(c.users.split("/")[1]) || PLAN_LIMITS[plan].seats },
    access: planAccess(plan),
  };
});

const KEY = "lp_clients_v1";
/** once: clear what the removed closing checklist had saved in this browser (progress, files, its demo client) */
function tidy(list: Client[] | null): Client[] | null {
  if (!localStorage.getItem("lp_clients_industry_v1")) return list;
  ["lp_clients_industry_v1", "lp_closing_v1"].forEach((k) => localStorage.removeItem(k));
  indexedDB.deleteDatabase("lp_doc_files_v1");
  if (!list) return list;
  const left = list.filter((c) => c.id !== "codenest-software").map((c) => ({ ...c, access: c.access.filter((a) => a !== "closing") }));
  localStorage.setItem(KEY, JSON.stringify(left));
  return left;
}
const listeners = new Set<() => void>();
let cache: Client[] | null = null;
function read(): Client[] {
  if (cache) return cache;
  if (typeof window === "undefined") return SEED;
  try { cache = tidy(JSON.parse(localStorage.getItem(KEY) ?? "null")) ?? SEED; } catch { cache = SEED; }
  // features that are gone from the list (own API switches) are dropped from what was saved
  // demo clients saved before they had an admin get the sample one
  cache = cache!.map((c) => ({ ...c, admin: c.admin.email ? c.admin : SEED.find((x) => x.id === c.id)?.admin ?? c.admin, access: c.access.filter((id) => ACCESS_ITEMS.some((a) => a.id === id)) }));
  return cache!;
}
function save(list: Client[]) {
  cache = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* full */ }
  listeners.forEach((l) => l());
}
export function useClients(): Client[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => SEED);
}
export function newClientId(name: string): string {
  const base = slug(name) || "client"; let id = base; let n = 2;
  while (read().some((c) => c.id === id)) id = `${base}-${n++}`;
  return id;
}
export function addClient(c: Client) { save([c, ...read()]); }
export function updateClient(id: string, patch: Partial<Client>) { save(read().map((c) => (c.id === id ? { ...c, ...patch } : c))); }

/** panel switched off by Super Admin (e.g. the subscription ended): nobody of the client can use it, the data is kept */
export const isPanelOff = (c: Client | undefined) => c?.status === "Suspended";
export function setPanel(c: Client, on: boolean) {
  updateClient(c.id, on ? { status: c.statusBefore ?? "Active", statusBefore: undefined } : { status: "Suspended", statusBefore: c.status });
}

/** can this client open this page? (locked items and pages not in the list are always allowed) */
export function canOpen(c: Client | undefined, href: string): boolean {
  if (!c) return true;
  const item = ACCESS_ITEMS.find((a) => a.href === href || a.setup === href);
  return !item || !!item.locked || c.access.includes(item.id);
}

/** the demo client this panel belongs to (Acme Realty) */
export const MY_CLIENT_ID = "acme-realty-pvt-ltd";
