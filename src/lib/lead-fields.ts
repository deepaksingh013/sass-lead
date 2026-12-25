"use client";

import { useSyncExternalStore } from "react";
import { matchOption, picksMany, type FieldShape } from "./field-types";

/**
 * Demo-only store for the lead fields: the client's own fields and their values, the Pincode / State entered for
 * leads added in the app, and how All Leads looks (columns, and which filters sit above the table). Kept in localStorage.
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

/** A field the client made themselves (Setup → Customer Fields, Import or Add lead), e.g. "Budget". Kinds: field-types.ts */
export interface CustomField extends FieldShape {
  id: string; label: string;
  /** telecaller can't save the lead update while this is empty */
  required?: boolean;
  /** switched off: not in the forms, the table or the filters (saved values are kept) */
  off?: boolean;
  /** section it sits in, e.g. "Address" → shown as Address › City. Empty = "Other details" */
  group?: string;
}
/** Built-in Pincode and State always sit in this section. */
export const ADDRESS = "Address";
export const OTHER = "Other details";
/** Pincode and State behave like the client's own text fields in the filters */
export const PLACE_FIELDS: CustomField[] = [
  { id: "pincode", label: "Pincode", type: "text", group: ADDRESS }, { id: "state", label: "State", type: "text", group: ADDRESS },
];

/** Filters every client has on All Leads (what each one offers: builtin-filters.ts). The client's own fields add one each, see leadFilters(). team = not for telecallers */
export const BUILTIN_FILTERS: { id: string; label: string; team?: boolean }[] = [
  { id: "status", label: "Status" }, { id: "campaign", label: "Campaign" }, { id: "added", label: "Added" }, { id: "followup", label: "Follow-up" },
  { id: "activity", label: "Activity" }, { id: "calls", label: "Calls" }, { id: "recording", label: "Recording" },
  { id: "remark", label: "Last remark" }, { id: "platform", label: "Platform" }, { id: "email", label: "Email" },
  { id: "assigned", label: "Assigned", team: true }, { id: "team", label: "Team", team: true }, { id: "branch", label: "Branch", team: true }, { id: "role", label: "Role", team: true },
];
/** above the table until the client chooses */
const TOP_FILTERS = ["campaign", "assigned", "added", "followup"];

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
  /** filters shown above the All Leads table, in order; not set = the usual four. "More filters" has all of them */
  top?: string[];
}

const ADDRESS_FIELDS: CustomField[] = [
  { id: "cf-house", label: "House / Flat no.", type: "text", group: ADDRESS },
  { id: "cf-area", label: "Area / Locality", type: "text", group: ADDRESS },
  { id: "cf-city", label: "City", type: "text", group: ADDRESS },
];
const REQ_FIELDS: CustomField[] = [
  { id: "cf-budget", label: "Budget", type: "amount", group: "Requirement" },
  { id: "cf-ptype", label: "Property type", type: "dropdown", options: ["1 BHK", "2 BHK", "3 BHK", "Villa", "Plot"], group: "Requirement" },
  { id: "cf-location", label: "Preferred location", type: "text", group: "Requirement" },
];

/** extra columns start hidden; turn them on from the Columns button */
const DEFAULTS: Store = {
  hidden: ["email", "platform", "remarks", "pincode", "cf-house", "cf-area"],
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
  // "Pick one" fields made before the other kinds came are dropdowns now
  if (cache!.custom.some((f) => (f.type as string) === "choice")) cache = { ...cache!, custom: cache!.custom.map((f) => ((f.type as string) === "choice" ? { ...f, type: "dropdown" as const } : f)) };
  return cache!;
}
/** every column id in the order the table shows them (new fields go to the end, before "Assigned to"; switched-off fields have none) */
export function columnOrder(st: Pick<Store, "custom" | "order">): string[] {
  const all = [...BUILTIN_COLUMNS.filter((c) => c.id !== "assigned").map((c) => c.id as string), ...st.custom.filter((c) => !c.off).map((c) => c.id), "assigned"];
  const kept = (st.order ?? []).filter((id) => all.includes(id));
  const missing = all.filter((id) => !kept.includes(id));
  const at = kept.indexOf("assigned");
  if (at < 0) return [...kept, ...missing];
  return [...kept.slice(0, at), ...missing.filter((id) => id !== "assigned"), ...kept.slice(at)];
}
/** Save the order of the columns as the person sees them (a column they don't have, e.g. "Assigned to" for a telecaller, keeps its place). */
export function saveColumnOrder(list: string[]) {
  const next = [...list];
  columnOrder(read()).forEach((id, i) => { if (!list.includes(id)) next.splice(i, 0, id); });
  saveLeadCols({ order: next });
}
export function saveLeadCols(patch: Partial<Store>) {
  cache = { ...read(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}
/** the field with this name in this section, if there is one */
export const fieldNamed = (st: Pick<Store, "custom">, label: string, group = "") =>
  st.custom.find((f) => f.label.trim().toLowerCase() === label.trim().toLowerCase() && (f.group ?? "") === group.trim());
/** Make a new field (or return the one with the same name). */
export function addCustomField(label: string, shape: FieldShape = { type: "text" }, group = ""): CustomField {
  const st = read();
  const g = group.trim();
  const same = fieldNamed(st, label, g);
  if (same) return same;
  const f: CustomField = { id: `cf-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, label: label.trim(), ...shape, group: g || undefined };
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
  saveLeadCols({ custom: st.custom.filter((f) => f.id !== id), hidden: st.hidden.filter((h) => h !== id), top: st.top?.filter((t) => t !== id), metaMaps });
}
export function updateCustomField(id: string, patch: Partial<CustomField>) {
  saveLeadCols({ custom: read().custom.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
}
/** Rename one option of a dropdown / radio / checkbox field; leads that have it get the new name too. */
export function renameOption(id: string, from: string, to: string) {
  const st = read();
  const f = st.custom.find((x) => x.id === id);
  if (!f?.options) return;
  const swap = (v: string) => (matchOption([from], v) ? to : v);
  const extra = Object.fromEntries(Object.entries(st.extra).map(([lead, vals]) => [lead, vals[id] ? { ...vals, [id]: picksMany(f) ? vals[id].split("\n").map(swap).join("\n") : swap(vals[id]) } : vals]));
  saveLeadCols({ extra, custom: st.custom.map((x) => (x.id === id ? { ...x, options: f.options!.map((o) => (o === from ? to : o)) } : x)) });
}

/* ---- filters on All Leads ---- */
export interface LeadFilter { id: string; label: string; group: string; field?: CustomField }
/** Every filter there is: about the lead, then one for each field that is switched on (section by section), then about the team. */
export function leadFilters(st: Pick<Store, "custom" | "groups">, agent = false): LeadFilter[] {
  const own = sectionsOf(st, true).flatMap((s) => [...s.fields, ...(s.name === ADDRESS ? PLACE_FIELDS : [])].map((f) => ({ id: f.id, label: f.label, group: s.name, field: f })));
  const builtin = (team: boolean) => BUILTIN_FILTERS.filter((b) => !!b.team === team).map((b) => ({ id: b.id, label: b.label, group: team ? "Team" : "Lead" }));
  return [...builtin(false), ...own, ...(agent ? [] : builtin(true))];
}
/** The ones above the table, in order. "More filters" has every one. */
export function topFilters(st: Pick<Store, "custom" | "groups" | "top">, agent = false): string[] {
  const ids = leadFilters(st, agent).map((f) => f.id);
  return (st.top ?? TOP_FILTERS).filter((id) => ids.includes(id));
}
/** Save the filters above the table (ids this person can't see, e.g. "Assigned" for a telecaller, stay as they were). */
export function saveTopFilters(list: string[], agent = false) {
  const st = read();
  const seen = leadFilters(st, agent).map((f) => f.id);
  saveLeadCols({ top: [...list, ...(st.top ?? TOP_FILTERS).filter((id) => !seen.includes(id) && !list.includes(id))] });
}
/** Put one filter above the table, e.g. right after its field was made. */
export function pinFilter(id: string) {
  const top = read().top ?? TOP_FILTERS;
  if (!top.includes(id)) saveLeadCols({ top: [...top, id] });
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
/** leads that came from Import or Add lead have only what was really entered; the sample leads get demo values */
const isSample = (leadId: string) => !/^(imp|lead)-/.test(leadId);
/** Pincode and State of a lead ("" when the form did not ask for them). */
export function locationOf(store: Pick<Store, "values">, leadId: string): Location {
  return store.values[leadId] ?? (isSample(leadId) ? PLACES[hash(leadId) % PLACES.length] : { pincode: "", state: "" });
}

/* ---- demo values for the ready-made fields, so the sample leads have something to show and filter ---- */
const TOWN: Record<string, [area: string, city: string]> = {
  "400069": ["Andheri East", "Mumbai"], "400053": ["Andheri West", "Mumbai"], "400601": ["Naupada", "Thane"], "400703": ["Vashi", "Navi Mumbai"],
  "411045": ["Baner", "Pune"], "560066": ["Whitefield", "Bengaluru"], "500081": ["Madhapur", "Hyderabad"], "380015": ["Satellite", "Ahmedabad"],
};
const BUDGETS = ["₹35 lakh", "₹45 lakh", "₹55 lakh", "₹60 lakh", "₹70 lakh", "₹75 lakh", "₹85 lakh", "₹95 lakh", "₹1.1 Cr", "₹1.3 Cr", "₹1.6 Cr", "₹2.2 Cr"];
const SPOTS = ["Andheri East", "Powai", "Thane West", "Baner", "Whitefield", "Hinjewadi", "Kharadi", "Gachibowli"];
function demoValue(st: Pick<Store, "values">, leadId: string, f: CustomField): string {
  if (!isSample(leadId)) return "";
  const h = hash(`${leadId}/${f.id}`), some = (share: number) => (h >>> 5) % 100 < share;
  const pick = (list: string[] = []) => (list.length ? list[(h >>> 13) % list.length] : "");
  const [area, city] = TOWN[locationOf(st, leadId).pincode] ?? ["", ""];
  switch (f.id) {
    case "cf-city": return city;
    case "cf-area": return some(60) ? area : "";
    case "cf-house": return some(40) ? `${"ABCD"[h % 4]}-${((h >>> 7) % 14) + 1}0${((h >>> 11) % 8) + 1}` : "";
    case "cf-budget": return some(72) ? pick(BUDGETS) : "";
    case "cf-ptype": return some(75) ? pick(f.options) : "";
    case "cf-location": return some(55) ? pick(SPOTS) : "";
    default: return "";
  }
}
/** What a lead has in one field, as it was saved. "" = not filled (see field-types.ts for how to read it). */
export function fieldValue(st: Pick<Store, "values" | "extra">, leadId: string, f: CustomField): string {
  if (f.id === "pincode" || f.id === "state") return locationOf(st, leadId)[f.id];
  return st.extra[leadId]?.[f.id] ?? demoValue(st, leadId, f);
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
