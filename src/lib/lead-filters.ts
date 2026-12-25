import {
  TODAY, addDays, amountText, cleanValue, dateText, fieldText, hasOptions, isFilled, isYesNo, linesOf, mondayOf, monthEnd, numberOf, picksMany,
  timeText, type FieldShape,
} from "./field-types";

/**
 * Automatic filters: every field gets one that fits its kind.
 *   dropdown, radio, checkbox   tick the options (the admin's own list, with how many leads have each)
 *   toggle, single tick, file   Yes / No
 *   number, amount, slider      easy ranges and From – To
 *   date, month, week, time     Today, This week… and From – To
 *   any text                    type a few letters, or tick a value the leads already have
 */
export type FilterField = FieldShape & {
  id: string; label: string;
  /* the rest is only for the built-in filters, see builtin-filters.ts */
  /** how a value is shown: "hot" → "Hot (70%+)", with its colour */
  look?: Record<string, { label: string; dot?: string }>;
  /** one choice at a time, because the choices overlap ("Today", "Last 3 days") */
  single?: boolean;
  /** every lead has a value, so "Not filled" makes no sense */
  always?: boolean;
  /** its own one-click date ranges */
  quick?: QuickRange[];
};
type AnyField = FieldShape & Partial<FilterField>;
export type FilterValue = {
  /** ticked values (any of them matches) */
  in?: string[];
  /** typed text: the value has these letters */
  text?: string;
  from?: string; to?: string;
};
export const NOT_FILLED = "__none";
export const FILLED = "__any";

export type FilterKind = "list" | "yesno" | "range" | "date" | "time" | "text";
export const filterKind = (f: FieldShape): FilterKind =>
  isYesNo(f) || f.type === "file" ? "yesno"
    : hasOptions(f.type) || f.type === "color" ? "list"
    : f.type === "number" || f.type === "amount" || f.type === "slider" ? "range"
    : f.type === "time" ? "time"
    : f.type === "date" || f.type === "datetime" || f.type === "month" || f.type === "week" ? "date" : "text";

export const isOn = (v?: FilterValue): v is FilterValue => !!v && !!(v.in?.length || v.text?.trim() || v.from || v.to);

/** same text, whatever the capitals and spaces */
const keyOf = (v: string) => v.toLowerCase().replace(/\s+/g, " ").trim();
/** first and last day a date value covers (a month or a week covers many) */
function daysOf(f: FieldShape, v: string): [string, string] {
  if (f.type === "month") return [`${v}-01`, monthEnd(`${v}-01`)];
  if (f.type === "week") return [v, addDays(v, 6)];
  return [v.slice(0, 10), v.slice(0, 10)];
}

/** Does a lead with this value pass the filter? */
export function matchField(f: FieldShape, fv: FilterValue | undefined, raw: string): boolean {
  if (!isOn(fv)) return true;
  const picks = fv.in ?? [];
  const kind = filterKind(f);
  const v = cleanValue(f, raw);
  if (kind === "yesno") return picks.includes((f.type === "file" ? v : v === "Yes") ? "Yes" : "No");
  if (!v) return picks.includes(NOT_FILLED);
  if (picks.includes(FILLED)) return true;
  if (kind === "list") return (picksMany(f) ? linesOf(v) : [v]).some((x) => picks.includes(x));
  if (kind === "text") {
    if (picks.some((p) => keyOf(p) === keyOf(v))) return true;
    const t = keyOf(fv.text ?? "");
    if (!t) return false;
    const hay = keyOf(`${v} ${fieldText(f, raw)}`);
    return hay.includes(t) || hay.replace(/\s/g, "").includes(t.replace(/\s/g, ""));
  }
  if (!fv.from && !fv.to) return false;
  if (kind === "range") { const n = Number(v); return (!fv.from || n >= Number(fv.from)) && (!fv.to || n <= Number(fv.to)); }
  const [a, b] = kind === "time" ? [v, v] : daysOf(f, v);
  return (!fv.from || b >= fv.from) && (!fv.to || a <= fv.to);
}

export interface FilterOption { value: string; label: string; n: number; dot?: string }
/**
 * The values to tick. `all` is what every lead has: it decides the list, so the list never jumps around.
 * `now` is what the leads that pass the other filters have: it gives the counts.
 */
export function optionCounts(f: AnyField, all: string[], now = all): FilterOption[] {
  const kind = filterKind(f);
  if (f.type === "longtext") return []; // notes and remarks are for searching, not for picking
  const out = new Map<string, FilterOption>();
  const make = (x: string): FilterOption => ({ value: x, label: f.look?.[x]?.label ?? (f.type === "text" || kind === "list" ? x : fieldText(f, x)), n: 0, dot: f.look?.[x]?.dot ?? (f.type === "color" && x.startsWith("#") ? x : undefined) });
  if (kind === "list") (f.options ?? []).forEach((o) => out.set(o, make(o)));
  const each = (raws: string[], use: (key: string, x: string) => void) => {
    for (const raw of raws) { const v = cleanValue(f, raw); if (v) for (const x of picksMany(f) ? linesOf(v) : [v]) use(kind === "text" ? keyOf(x) : x, x); }
  };
  let filled = 0;
  each(all, (k, x) => { filled++; if (!out.has(k)) out.set(k, make(x)); });
  each(now, (k) => { const o = out.get(k); if (o) o.n++; });
  const list = [...out.values()];
  if (kind === "list") return list;
  // text: only worth listing when leads share values (a city), not when every one is different (a house number)
  if (list.length > 12 && list.length > filled / 2) return [];
  return list.sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, 60);
}

/* ---------- ready ranges ---------- */
export interface QuickRange { label: string; from?: string; to?: string }
const DATE_RANGES: QuickRange[] = (() => {
  const mon = mondayOf(TODAY), first = `${TODAY.slice(0, 7)}-01`, next = addDays(monthEnd(first), 1);
  return [
    { label: "Today", from: TODAY, to: TODAY },
    { label: "This week", from: mon, to: addDays(mon, 6) },
    { label: "This month", from: first, to: monthEnd(first) },
    { label: "Next month", from: next, to: monthEnd(next) },
    { label: "Before today", to: addDays(TODAY, -1) },
  ];
})();
const TIME_RANGES: QuickRange[] = [
  { label: "Morning (before 12 PM)", to: "11:59" }, { label: "Afternoon (12 – 4 PM)", from: "12:00", to: "15:59" },
  { label: "Evening (4 – 8 PM)", from: "16:00", to: "19:59" }, { label: "Night (after 8 PM)", from: "20:00" },
];
/** 8730000 → 8500000, 47 → 45, 7 → 7 */
const round = (n: number) => { const step = n < 20 ? 1 : 5 * 10 ** (Math.floor(Math.log10(n)) - 1); return Math.round(n / step) * step; };
const rangeText = (f: FieldShape, from?: string, to?: string) => {
  const kind = filterKind(f);
  const t = (x: string) => (kind === "time" ? timeText(x) : kind === "date" ? dateText(x).replace(` ${TODAY.slice(0, 4)}`, "") : f.type === "amount" ? amountText(Number(x)) : x);
  return from && to ? (from === to ? t(from) : `${t(from)} – ${t(to)}`) : from ? (kind === "range" ? `${t(from)} or more` : `From ${t(from)}`) : to ? `Up to ${t(to)}` : "";
};
/** One-click ranges: fixed ones for dates and times, for numbers four that fit the values the leads have. Counts are of `now`. */
export function quickRanges(f: AnyField, all: string[], now = all): (QuickRange & { n: number })[] {
  const kind = filterKind(f);
  let list: QuickRange[] = f.quick ?? (kind === "date" ? DATE_RANGES : kind === "time" ? TIME_RANGES : []);
  if (kind === "range") {
    const nums = all.map((r) => numberOf(f.type, r)).filter((n): n is number => n !== null && n >= 0).sort((a, b) => a - b);
    const cuts = [...new Set([0.25, 0.5, 0.75].map((q) => round(nums[Math.floor(q * (nums.length - 1))] ?? 0)))].filter((c) => c > 0).map(String);
    if (new Set(nums).size > 3 && cuts.length) list = [{ label: "", to: cuts[0] }, ...cuts.slice(1).map((c, i) => ({ label: "", from: cuts[i], to: c })), { label: "", from: cuts[cuts.length - 1] }];
  }
  return list.map((r) => ({ ...r, label: r.label || rangeText(f, r.from, r.to), n: now.filter((raw) => matchField(f, { from: r.from, to: r.to }, raw)).length }));
}

export const countNotFilled = (f: FieldShape, raws: string[]) => raws.filter((r) => !isFilled(f, r)).length;

/** What the filter button says: "Any", "2 BHK, 3 BHK", "₹50 lakh – ₹1 Cr", "This week". */
export function filterText(f: AnyField, fv?: FilterValue): string {
  if (!isOn(fv)) return "Any";
  if (fv.text?.trim()) return `“${fv.text.trim()}”`;
  if (fv.from || fv.to) return [...(f.quick ?? []), ...DATE_RANGES, ...TIME_RANGES].find((r) => r.from === fv.from && r.to === fv.to)?.label.replace(/ \(.*/, "") ?? rangeText(f, fv.from, fv.to);
  const name = (x: string) => (x === NOT_FILLED ? "Not filled" : x === FILLED ? "Filled" : f.look?.[x]?.label ?? (f.type === "file" ? (x === "Yes" ? "Has file" : "No file") : x));
  const picks = fv.in ?? [];
  return picks.length > 2 ? `${picks.length} selected` : picks.map(name).join(", ");
}
