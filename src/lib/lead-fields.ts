"use client";

import { useSyncExternalStore } from "react";

/**
 * Demo-only store for the All Leads table: which columns are hidden, and the Pincode / State
 * entered for leads added in the app. Kept in localStorage.
 *
 * Pincode and State are fixed lead columns. They come from Meta's standard form questions
 * (`zip_code` / `post_code` and `state`) when the client's form asks them, from an Excel import, or are typed in.
 */

/** Table columns that can be hidden (Lead and Actions always stay). */
export const BUILTIN_COLUMNS = [
  { id: "mobile", label: "Mobile" },
  { id: "email", label: "Email" },
  { id: "status", label: "Status" },
  { id: "campaign", label: "Campaign" },
  { id: "platform", label: "Platform" },
  { id: "added", label: "Added on" },
  { id: "pincode", label: "Pincode" },
  { id: "state", label: "State" },
  { id: "followup", label: "Next follow-up" },
  { id: "remarks", label: "Last remark" },
  { id: "recording", label: "Recording" },
  { id: "assigned", label: "Assigned to" },
] as const;

/** A field the client made themselves (from Import, Add lead or the Columns menu), e.g. "Budget". */
export type CustomFieldType = "text" | "number" | "date" | "choice";
export interface CustomField {
  id: string; label: string; type: CustomFieldType; options?: string[];
  /** telecaller can't save the lead update while this is empty */
  required?: boolean;
  /** hidden from Add lead / Update (old values are kept) */
  off?: boolean;
  /** section it sits in, e.g. "Address" → shown as Address › City. Empty = "Other details" */
  group?: string;
}
/** Built-in Pincode and State always sit in this section. */
export const ADDRESS = "Address";
export const OTHER = "Other details";
export const CUSTOM_TYPES: { value: CustomFieldType; label: string }[] = [
  { value: "text", label: "Text" }, { value: "number", label: "Number" }, { value: "date", label: "Date" }, { value: "choice", label: "Pick one" },
];

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan",
  "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export type Location = { pincode: string; state: string };
interface Store {
  hidden: string[];
  values: Record<string, Location>;
  /** the client's own fields */
  custom: CustomField[];
  /** values of the client's own fields: lead id → field id → value */
  extra: Record<string, Record<string, string>>;
  /** Meta instant form name → form question → field it is saved into */
  metaMaps: Record<string, Record<string, string>>;
  /** order of the sections (a section can be empty for a while) */
  groups: string[];
  /** order of the table columns (built-in ids and custom field ids); empty = default order */
  order: string[];
}

const ADDRESS_FIELDS: CustomField[] = [
  { id: "cf-house", label: "House / Flat no.", type: "text", group: ADDRESS },
  { id: "cf-area", label: "Area / Locality", type: "text", group: ADDRESS },
  { id: "cf-city", label: "City", type: "text", group: ADDRESS },
];
const REQ_FIELDS: CustomField[] = [
  { id: "cf-budget", label: "Budget", type: "text", group: "Requirement" },
  { id: "cf-ptype", label: "Property type", type: "choice", options: ["1 BHK", "2 BHK", "3 BHK", "Villa", "Plot"], group: "Requirement" },
  { id: "cf-location", label: "Preferred location", type: "text", group: "Requirement" },
];

/** extra columns start hidden; turn them on from the Columns button */
const DEFAULTS: Store = {
  hidden: ["email", "platform", "remarks", "pincode"],
  values: {},
  custom: [...ADDRESS_FIELDS, ...REQ_FIELDS],
  extra: {
    "ravi-kulkarni": { "cf-budget": "₹85 lakh", "cf-ptype": "2 BHK", "cf-location": "Andheri East", "cf-house": "B-704, Sai Heights", "cf-area": "Wakad", "cf-city": "Pune" },
    "deepak-singh": { "cf-budget": "₹1.1 Cr", "cf-ptype": "3 BHK" }, "nikhil-bose": { "cf-budget": "₹70 lakh" },
  },
  metaMaps: {},
  groups: [ADDRESS, "Requirement"],
  order: [],
};
const KEY = "lp_lead_cols_v5";
const listeners = new Set<() => void>();
let cache: Store | null = null;

function read(): Store {
  if (cache) return cache;
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const saved = localStorage.getItem(KEY);
    const v4 = !saved && localStorage.getItem("lp_lead_cols_v4");
    if (v4) {
      // before sections: keep everything, put the demo fields in their sections and add the address parts
      const o: Store = { ...DEFAULTS, ...JSON.parse(v4) };
      const known: Record<string, string> = { "cf-budget": "Requirement", "cf-ptype": "Requirement", "cf-location": "Requirement" };
      const custom = o.custom.map((f) => (f.group || !known[f.id] ? f : { ...f, group: known[f.id] }));
      cache = { ...o, custom: [...ADDRESS_FIELDS.filter((a) => !custom.some((f) => f.label.toLowerCase() === a.label.toLowerCase())), ...custom], groups: DEFAULTS.groups };
    } else {
      // keep Pincode / State typed in before v4
      const old = saved ? {} : { values: JSON.parse(localStorage.getItem("lp_lead_cols_v3") ?? "{}").values ?? {} };
      cache = { ...DEFAULTS, ...old, ...JSON.parse(saved ?? "{}") };
    }
  } catch { cache = DEFAULTS; }
  return cache!;
}
/** every column id in the order the table shows them (new fields go to the end, before "Assigned to") */
export function columnOrder(st: Pick<Store, "custom" | "order">): string[] {
  const all = [...BUILTIN_COLUMNS.filter((c) => c.id !== "assigned").map((c) => c.id as string), ...st.custom.map((c) => c.id), "assigned"];
  const kept = (st.order ?? []).filter((id) => all.includes(id));
  const missing = all.filter((id) => !kept.includes(id));
  const at = kept.indexOf("assigned");
  if (at < 0) return [...kept, ...missing];
  return [...kept.slice(0, at), ...missing.filter((id) => id !== "assigned"), ...kept.slice(at)];
}
/** swap a column with its neighbour in the list the person sees */
export function moveColumn(list: string[], id: string, dir: -1 | 1) {
  const i = list.indexOf(id); const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  const full = columnOrder(read());
  const a = full.indexOf(list[i]); const b = full.indexOf(list[j]);
  [full[a], full[b]] = [full[b], full[a]];
  saveLeadCols({ order: full });
}
export function saveLeadCols(patch: Partial<Store>) {
  cache = { ...read(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}
/** Make a new field (or return the one with the same name). */
export function addCustomField(label: string, type: CustomFieldType = "text", options?: string[], group = ""): CustomField {
  const st = read();
  const name = label.trim();
  const g = group.trim();
  const same = st.custom.find((f) => f.label.toLowerCase() === name.toLowerCase() && (f.group ?? "") === g);
  if (same) return same;
  const f: CustomField = { id: `cf-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, label: name, type, options: type === "choice" ? options ?? [] : undefined, group: g || undefined };
  saveLeadCols({ custom: [...st.custom, f], groups: g && !st.groups.includes(g) ? [...st.groups, g] : st.groups });
  return f;
}

/* ---- sections (Address › City, Requirement › Budget…) ---- */
export interface Section { name: string; fields: CustomField[] }
/** Sections in order: Address first, then the client's, then fields with no section. */
export function sectionsOf(st: Pick<Store, "custom" | "groups">, onlyShown = false): Section[] {
  const list = onlyShown ? st.custom.filter((f) => !f.off) : st.custom;
  const names = [ADDRESS, ...st.groups.filter((g) => g !== ADDRESS)];
  list.forEach((f) => { if (f.group && !names.includes(f.group)) names.push(f.group); });
  return [...names.map((name) => ({ name, fields: list.filter((f) => f.group === name) })), { name: OTHER, fields: list.filter((f) => !f.group) }];
}
/** "Address › City" */
export const fullLabel = (f: CustomField) => (f.group ? `${f.group} › ${f.label}` : f.label);
export function addSection(name: string) {
  const st = read();
  const n = name.trim();
  if (!n || n === OTHER || st.groups.some((g) => g.toLowerCase() === n.toLowerCase())) return;
  saveLeadCols({ groups: [...st.groups, n] });
}
export function renameSection(from: string, to: string) {
  const st = read();
  const n = to.trim();
  if (!n || from === ADDRESS || st.groups.some((g) => g !== from && g.toLowerCase() === n.toLowerCase())) return;
  saveLeadCols({ groups: st.groups.map((g) => (g === from ? n : g)), custom: st.custom.map((f) => (f.group === from ? { ...f, group: n } : f)) });
}
/** Remove a section; its fields move to "Other details" (nothing is lost). */
export function removeSection(name: string) {
  const st = read();
  if (name === ADDRESS) return;
  saveLeadCols({ groups: st.groups.filter((g) => g !== name), custom: st.custom.map((f) => (f.group === name ? { ...f, group: undefined } : f)) });
}
export function moveSection(name: string, dir: -1 | 1) {
  const list = [...read().groups.filter((g) => g !== ADDRESS)];
  const i = list.indexOf(name), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  saveLeadCols({ groups: [ADDRESS, ...list] });
}
export function removeCustomField(id: string) {
  const st = read();
  const metaMaps = Object.fromEntries(Object.entries(st.metaMaps).map(([form, m]) => [form, Object.fromEntries(Object.entries(m).map(([q, v]) => [q, v === id ? "skip" : v]))]));
  saveLeadCols({ custom: st.custom.filter((f) => f.id !== id), hidden: st.hidden.filter((h) => h !== id), metaMaps });
}
export function updateCustomField(id: string, patch: Partial<CustomField>) {
  const st = read();
  saveLeadCols({ custom: st.custom.map((f) => (f.id === id ? { ...f, ...patch, options: (patch.type ?? f.type) === "choice" ? patch.options ?? f.options ?? [] : undefined } : f)) });
}
/** Move a field up (-1) or down (+1) inside its section. */
export function moveCustomField(id: string, dir: -1 | 1) {
  const list = [...read().custom];
  const i = list.findIndex((f) => f.id === id);
  if (i < 0) return;
  let j = i + dir;
  while (j >= 0 && j < list.length && (list[j].group ?? "") !== (list[i].group ?? "")) j += dir;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  saveLeadCols({ custom: list });
}
/** Save which lead field each question of one Meta form goes into. */
export function saveMetaMap(form: string, map: Record<string, string>) {
  const st = read();
  saveLeadCols({ metaMaps: { ...st.metaMaps, [form]: map } });
}
/** Save the client's own field values for one lead. */
export function saveExtra(leadId: string, vals: Record<string, string>) {
  const st = read();
  saveLeadCols({ extra: { ...st.extra, [leadId]: { ...st.extra[leadId], ...vals } } });
}
/** "full_name" → "Full name" */
export const prettyLabel = (col: string) => { const t = col.replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };

export function useLeadCols(): Store {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => DEFAULTS);
}

/* ---- demo Pincode / State for the sample leads ---- */
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const PLACES: Location[] = [
  { pincode: "400069", state: "Maharashtra" }, { pincode: "400053", state: "Maharashtra" }, { pincode: "400601", state: "Maharashtra" },
  { pincode: "400703", state: "Maharashtra" }, { pincode: "411045", state: "Maharashtra" }, { pincode: "560066", state: "Karnataka" },
  { pincode: "500081", state: "Telangana" }, { pincode: "380015", state: "Gujarat" }, { pincode: "", state: "" },
];
/** Pincode and State of a lead ("" when the form did not ask for them). */
export function locationOf(store: Store, leadId: string): Location {
  return store.values[leadId] ?? PLACES[hash(leadId) % PLACES.length];
}
export const isPincode = (v: string) => /^[1-9]\d{5}$/.test(v);

/** State from an Indian pincode (by its first digits, India Post zones). "" when unknown. */
export function stateFromPincode(pin: string): string {
  if (!isPincode(pin)) return "";
  const p3 = Number(pin.slice(0, 3)), p2 = Number(pin.slice(0, 2));
  if (p3 === 403) return "Goa";
  if (p3 === 744) return "Andaman and Nicobar Islands";
  const ranges: [number, number, string][] = [
    [11, 11, "Delhi"], [12, 13, "Haryana"], [14, 16, "Punjab"], [17, 17, "Himachal Pradesh"], [18, 19, "Jammu and Kashmir"],
    [20, 23, "Uttar Pradesh"], [24, 26, "Uttarakhand"], [27, 28, "Uttar Pradesh"], [30, 34, "Rajasthan"], [36, 39, "Gujarat"],
    [40, 44, "Maharashtra"], [45, 48, "Madhya Pradesh"], [49, 49, "Chhattisgarh"], [50, 50, "Telangana"], [51, 53, "Andhra Pradesh"],
    [56, 59, "Karnataka"], [60, 66, "Tamil Nadu"], [67, 69, "Kerala"], [70, 74, "West Bengal"], [75, 77, "Odisha"],
    [78, 78, "Assam"], [79, 79, "Arunachal Pradesh"], [80, 80, "Bihar"], [81, 83, "Jharkhand"], [84, 85, "Bihar"],
  ];
  return ranges.find(([a, b]) => p2 >= a && p2 <= b)?.[2] ?? "";
}
