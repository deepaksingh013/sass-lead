"use client";

import { useSyncExternalStore } from "react";
import { STATUSES, type Status } from "./data";

/** Demo-only store: each company's call statuses and the fields asked for each one. Kept in localStorage. */

export type FieldType = "datetime" | "choice" | "text" | "number" | "yesno";

export interface StatusField {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string[]; // for "choice"
}

export interface StatusDef {
  id: string;
  name: string;
  color: string;
  icon: string; // key of STATUS_ICONS
  hint: string;
  type: Status["type"];
  active: boolean;
  /** shown as a tab on All Leads (order = order of the list) */
  tab?: boolean;
  fields: StatusField[];
}

/** "New" can't be switched off, deleted or removed from the tabs. ("All" is always the first tab.) */
export const FIXED_STATUS = "new";
export const isFixedStatus = (id: string) => id === FIXED_STATUS;

export interface StatusConfig {
  statuses: StatusDef[];
  quickNotes: string[];
  whatsappOnFollowUp: boolean;
}

export const FIELD_TYPES: { type: FieldType; label: string; hint: string }[] = [
  { type: "datetime", label: "Date & time", hint: "e.g. When to call back" },
  { type: "choice", label: "Choose one", hint: "e.g. Reason, Course, Property type" },
  { type: "yesno", label: "Yes / No", hint: "e.g. Documents collected?" },
  { type: "text", label: "Short text", hint: "e.g. Preferred location" },
  { type: "number", label: "Number", hint: "e.g. Family members" },
];

const fid = () => Math.random().toString(36).slice(2, 8);

const LOOK: Record<string, [string, string]> = {
  new: ["circle-dot", "Not called yet"], pending: ["clock", "Call not finished"], callback: ["phone-forwarded", "Call again later"],
  notconnected: ["phone-off", "Didn't pick up"], interested: ["thumbs-up", "Wants to buy"], holding: ["pause", "Will decide later"],
  notinterested: ["thumbs-down", "Not buying"], wrong: ["circle-x", "Number is wrong"],
  sitevisit: ["map-pin", "Visit date fixed"], visitdone: ["home", "Saw the project"], booked: ["circle-check", "Flat booked"],
};
const FIELDS: Record<string, StatusField[]> = {
  callback: [{ id: "f1", label: "When to call back?", type: "datetime", required: true }],
  notconnected: [{ id: "f2", label: "What happened?", type: "choice", required: true, options: ["No answer", "Busy", "Switched off", "Out of network"] }],
  interested: [
    { id: "f3", label: "Next follow-up", type: "datetime", required: true },
    { id: "f4", label: "Looking for", type: "choice", required: false, options: ["1 BHK", "2 BHK", "3 BHK", "Plot"] },
    { id: "f5", label: "Site visit planned?", type: "yesno", required: false },
  ],
  holding: [{ id: "f6", label: "Check back on", type: "datetime", required: true }],
  sitevisit: [
    { id: "f8", label: "Visit date & time", type: "datetime", required: true },
    { id: "f9", label: "Which project?", type: "choice", required: false, options: ["Skyline Heights", "Green Park", "Acme Residency"] },
    { id: "f10", label: "Pickup needed?", type: "yesno", required: false },
  ],
  visitdone: [
    { id: "f11", label: "Did the customer like it?", type: "choice", required: true, options: ["Liked it", "Thinking", "Didn't like"] },
    { id: "f12", label: "Next follow-up", type: "datetime", required: true },
  ],
  booked: [
    { id: "f13", label: "Flat / unit no.", type: "text", required: true },
    { id: "f14", label: "Booking amount (₹)", type: "number", required: false },
  ],
  notinterested: [{ id: "f7", label: "Why not interested?", type: "choice", required: true, options: ["Budget too high", "Bought elsewhere", "Location too far", "Just enquiring", "Other"] }],
};

const toDef = (s: Status): StatusDef => ({
  id: s.id, name: s.name, color: s.color, type: s.type, active: s.active, tab: s.column,
  icon: LOOK[s.id]?.[0] ?? "tag", hint: LOOK[s.id]?.[1] ?? "", fields: FIELDS[s.id] ?? [],
});
const DEFAULTS: StatusConfig = {
  statuses: STATUSES.map(toDef),
  quickNotes: ["Send brochure", "Call after salary", "Asked about parking", "Will visit Sunday", "Talk to family first"],
  whatsappOnFollowUp: true,
};

const KEY = "lp_status_config_v2";
const OLD_KEY = "lp_status_config_v1";
const listeners = new Set<() => void>();
let cache: StatusConfig | null = null;

function read(): StatusConfig {
  if (cache) return cache;
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const saved = localStorage.getItem(KEY);
    cache = fix({ ...DEFAULTS, ...JSON.parse(saved ?? "{}") });
    // statuses saved before the site-visit demo statuses: keep them and add those after "Interested"
    const old = !saved && localStorage.getItem(OLD_KEY);
    if (old) {
      const list: StatusDef[] = JSON.parse(old).statuses ?? cache.statuses;
      const pack = STATUSES.filter((x) => ["sitevisit", "visitdone", "booked"].includes(x.id) && !list.some((s) => s.id === x.id)).map(toDef);
      const at = list.findIndex((s) => s.id === "interested") + 1 || list.length;
      cache = fix({ ...cache, statuses: [...list.slice(0, at), ...pack, ...list.slice(at)] });
    }
  } catch { cache = DEFAULTS; }
  return cache!;
}

/** New is always on, always a tab and always first */
function fix(c: StatusConfig): StatusConfig {
  let list = c.statuses.map((s) => ({ ...s, tab: s.tab ?? s.active }));
  const fixed = list.find((s) => isFixedStatus(s.id)) ?? DEFAULTS.statuses.find((s) => isFixedStatus(s.id))!;
  list = [{ ...fixed, active: true, tab: true }, ...list.filter((s) => !isFixedStatus(s.id))];
  return { ...c, statuses: list };
}

/** Statuses shown as tabs on All Leads, in order (New first). */
export const tabStatuses = (c: StatusConfig) => c.statuses.filter((s) => s.active && s.tab);

export function saveStatusConfig(patch: Partial<StatusConfig>) {
  cache = fix({ ...read(), ...patch });
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

export function resetStatusConfig() {
  cache = DEFAULTS;
  localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export function useStatusConfig(): StatusConfig {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => DEFAULTS);
}

export const newField = (type: FieldType): StatusField => ({
  id: fid(),
  type,
  required: type === "datetime",
  label: type === "datetime" ? "When to call next?" : type === "choice" ? "Choose one" : type === "yesno" ? "Yes or no?" : type === "number" ? "How many?" : "Details",
  options: type === "choice" ? ["Option 1", "Option 2"] : undefined,
});
