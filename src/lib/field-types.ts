import { clockText, dayText } from "./when";

/**
 * Every kind of field a client can make in Setup → Customer Fields, and how a value of each kind is read,
 * checked and shown. A value is always saved as text:
 *   number, amount, slider    digits, e.g. "8500000"
 *   date, week                "2027-01-15" (a week is saved as its Monday)
 *   date & time               "2027-01-15T16:30"
 *   month · time              "2027-01" · "16:30"
 *   checkbox with options     one ticked option per line
 *   toggle, single checkbox   "Yes" / "No"
 *   file                      "<key>|<file name>" (the file itself is kept by lead-files.ts)
 * Text that came from an import, or from before the kind was changed ("₹85 lakh", "2bhk", "15/01/2027"), is
 * understood when it is read. It is never thrown away.
 */
export type FieldType =
  | "text" | "longtext" | "phone" | "email" | "link"
  | "dropdown" | "radio" | "checkbox" | "toggle"
  | "number" | "amount" | "slider"
  | "date" | "time" | "datetime" | "month" | "week"
  | "file" | "color";

/** the parts of a field that decide how its value is read */
export interface FieldShape { type: FieldType; options?: string[]; min?: number; max?: number }

export const FIELD_GROUPS: { group: string; items: { type: FieldType; label: string; eg: string }[] }[] = [
  { group: "Text", items: [
    { type: "text", label: "Short text", eg: "City, company name" },
    { type: "longtext", label: "Long text", eg: "Notes, full address" },
    { type: "phone", label: "Phone", eg: "98200 14410" },
    { type: "email", label: "Email", eg: "name@gmail.com" },
    { type: "link", label: "Link", eg: "Website, map location" },
  ] },
  { group: "Choices", items: [
    { type: "dropdown", label: "Dropdown", eg: "Pick one from a list" },
    { type: "radio", label: "Radio", eg: "Pick one, all in view" },
    { type: "checkbox", label: "Checkbox", eg: "Tick one or more" },
    { type: "toggle", label: "Toggle", eg: "Yes / No switch" },
  ] },
  { group: "Numbers", items: [
    { type: "number", label: "Number", eg: "Age, seats, area" },
    { type: "amount", label: "Amount ₹", eg: "85 lakh, 1.2 Cr" },
    { type: "slider", label: "Slider", eg: "Drag from 0 to 10" },
  ] },
  { group: "Date & time", items: [
    { type: "date", label: "Date", eg: "15 Jan 2027" },
    { type: "time", label: "Time", eg: "4:30 PM" },
    { type: "datetime", label: "Date & time", eg: "15 Jan, 4:30 PM" },
    { type: "month", label: "Month", eg: "Jan 2027" },
    { type: "week", label: "Week", eg: "11 – 17 Jan" },
  ] },
  { group: "More", items: [
    { type: "file", label: "File / photo", eg: "PDF, photo, Excel" },
    { type: "color", label: "Colour", eg: "Pick a colour" },
  ] },
];
export const typeLabel = (t: FieldType) => FIELD_GROUPS.flatMap((g) => g.items).find((x) => x.type === t)?.label ?? t;

export const hasOptions = (t: FieldType) => t === "dropdown" || t === "radio" || t === "checkbox";
/** a plain Yes / No: a toggle, or a checkbox without options (one tick box) */
export const isYesNo = (f: FieldShape) => f.type === "toggle" || (f.type === "checkbox" && !f.options?.length);
/** a checkbox field where several options can be ticked */
export const picksMany = (f: FieldShape) => f.type === "checkbox" && !!f.options?.length;
export const linesOf = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);
export const sliderOf = (f: FieldShape) => ({ min: f.min ?? 0, max: f.max ?? 10 });

/* ---------- options ---------- */
const flat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
/** the option a text means: "2bhk" → "2 BHK" */
export function matchOption(options: string[], raw: string): string | undefined {
  const t = raw.trim().toLowerCase();
  const same = options.find((o) => o.toLowerCase() === t);
  if (same || !flat(t)) return same;
  const near = options.filter((o) => flat(o) === flat(t));
  return near.length === 1 ? near[0] : undefined;
}
/** "1 BHK, 2 BHK" or one per line → a clean list without repeats */
export const splitOptions = (text: string) => uniq(text.split(/[,\n\r\t;]+/).map((x) => x.trim()).filter(Boolean));
const uniq = (list: string[]) => list.filter((x, i) => list.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);
/** easy order for a list of values: by amount when they are all amounts, else 1, 2, 10 … A, B, C */
export const sortValues = (list: string[]) => {
  const nums = list.map(amountOf);
  return nums.every((n) => n !== null)
    ? [...list].sort((a, b) => amountOf(a)! - amountOf(b)!)
    : [...list].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
};

/* ---------- numbers and amounts ---------- */
const UNITS: Record<string, number> = { c: 1e7, l: 1e5, k: 1e3, t: 1e3 };
/** "₹85 lakh", "1.1 Cr", "1 crore 20 lakh", "85,00,000", "50-60 lakh" (the higher one) → rupees. null = not an amount */
export function amountOf(text: string): number | null {
  const t = text.toLowerCase().replace(/,/g, "").replace(/₹|\b(rs|inr|only|above|below|under|over|upto|up to|around|about|approx|max|min)\b\.?/g, " ");
  const last = t.split(/–|—|-|\bto\b/).filter((x) => x.replace(/[\s/+.]/g, "")).pop() ?? "";
  let sum = 0, found = 0, bare = 0;
  const rest = last.replace(/(\d+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|l|thousand|k)?(?![a-z\d])/g, (_, n: string, unit?: string) => {
    sum += Number(n) * (unit ? UNITS[unit[0]] : 1); found++; if (!unit) bare++; return " ";
  });
  return found && (found === 1 || !bare) && !rest.replace(/[\s/+.]/g, "") ? Math.round(sum) : null;
}
/** 8500000 → "₹85 lakh". exact: only when nothing is rounded off ("₹85,50,500") */
export function amountText(n: number, exact = false): string {
  const short = (unit: number, name: string) => {
    const x = Math.round((n / unit) * 100) / 100;
    return exact && Math.round(x * unit) !== n ? "" : `₹${x} ${name}`;
  };
  return (n >= 1e7 && short(1e7, "Cr")) || (n >= 1e5 && short(1e5, "lakh")) || `₹${n.toLocaleString("en-IN")}`;
}
/** the number in a value, for number, amount and slider fields */
export function numberOf(type: FieldType, raw: string): number | null {
  if (type === "amount") return amountOf(raw);
  const m = /-?\d[\d,]*(?:\.\d+)?/.exec(raw);
  return m ? Number(m[0].replace(/,/g, "")) : null;
}

/* ---------- dates and times ---------- */
/** the demo's "today" (see lead-meta.ts). The real app uses the real date. */
export const TODAY = "2026-12-20";
const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d || 1); };
export const addDays = (iso: string, n: number) => { const d = dateOf(iso); d.setDate(d.getDate() + n); return isoOf(d); };
export const mondayOf = (iso: string) => addDays(iso, -((dateOf(iso).getDay() + 6) % 7));
export const monthEnd = (iso: string) => { const d = dateOf(iso); return isoOf(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "4:30 pm", "16:30", "4 pm" → "16:30" */
function readTime(raw: string): string {
  const x = /^(\d{1,2})(?:[:.](\d{2}))?(?::\d{2})?\s*([ap])?\.?(?:m\.?)?$/i.exec(raw.trim());
  if (!x || (!x[2] && !x[3])) return "";
  let h = Number(x[1]); const m = Number(x[2] ?? 0);
  if (x[3]) { if (h < 1 || h > 12) return ""; h = (h % 12) + (x[3].toLowerCase() === "p" ? 12 : 0); }
  return h < 24 && m < 60 ? `${pad(h)}:${pad(m)}` : "";
}
/** "15/01/2027", "15 Jan 2027", "Jan 2027", "15-1-27 4:30 pm" → day and time */
function readDate(raw: string): { day: string; time: string } | null {
  const t = raw.trim().toLowerCase();
  let y: number, m: number, d: number, rest: string;
  const year = (s: string) => (s.length === 2 ? 2000 + Number(s) : Number(s));
  let x: RegExpExecArray | null;
  if ((x = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?(.*)$/.exec(t))) { y = Number(x[1]); m = Number(x[2]); d = Number(x[3] ?? 1); rest = x[4]; }
  else if ((x = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4}|\d{2})(.*)$/.exec(t))) {
    d = Number(x[1]); m = Number(x[2]); y = year(x[3]); rest = x[4];
    if (m > 12 && d <= 12) [d, m] = [m, d];
  }
  else if ((x = /^(\d{1,2})(?:st|nd|rd|th)?[\s\-,]+([a-z]{3,9})[\s\-,]+(\d{4}|\d{2})(.*)$/.exec(t))) { d = Number(x[1]); m = MONTHS.indexOf(x[2].slice(0, 3)) + 1; y = year(x[3]); rest = x[4]; }
  else if ((x = /^([a-z]{3,9})[\s\-,]+(?:(\d{1,2})(?:st|nd|rd|th)?[\s,]+)?(\d{4})(.*)$/.exec(t))) { m = MONTHS.indexOf(x[1].slice(0, 3)) + 1; d = Number(x[2] ?? 1); y = Number(x[3]); rest = x[4]; }
  else return null;
  const real = new Date(y, m - 1, d);
  if (y < 1900 || m < 1 || m > 12 || real.getMonth() !== m - 1 || real.getDate() !== d) return null;
  return { day: isoOf(real), time: readTime(rest.replace(/^[t,\s]+/, "")) };
}
export const dateText = (iso: string) => { const d = dateOf(iso); return `${dayText(d)} ${d.getFullYear()}`; };
export const timeText = (t: string) => { const [h, m] = t.split(":").map(Number); return clockText(new Date(2026, 0, 1, h, m)); };
export const monthText = (ym: string) => dateText(`${ym}-01`).replace(/^\d+ /, "");
export const weekText = (mon: string) => { const end = addDays(mon, 6); return `${mon.slice(0, 7) === end.slice(0, 7) ? dateOf(mon).getDate() : dayText(dateOf(mon))} – ${dateText(end)}`; };

/* ---------- reading a value ---------- */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** the address of a link that is safe to open (http or https only), else "" */
export function safeLink(v: string): string {
  try { const u = new URL(v); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : ""; } catch { return ""; }
}

/** The value in the form its input needs. "" when it is empty or does not fit the kind. */
export function cleanValue(f: FieldShape, raw: string): string {
  const v = raw.trim();
  if (!v) return "";
  if (isYesNo(f)) return /^(yes|y|true|1|on|haan?|✓)$/i.test(v) ? "Yes" : /^(no|n|false|0|off|nahin?)$/i.test(v) ? "No" : "";
  const opts = f.options ?? [];
  switch (f.type) {
    case "dropdown": case "radio": return matchOption(opts, v) ?? v;
    case "checkbox": {
      const parts = v.includes("\n") ? linesOf(v) : matchOption(opts, v) ? [v] : v.split(/[,;|]/).map((x) => x.trim()).filter(Boolean);
      const got = uniq(parts.map((p) => matchOption(opts, p) ?? p));
      return [...opts.filter((o) => got.includes(o)), ...got.filter((g) => !opts.includes(g))].join("\n");
    }
    case "number": case "amount": { const n = numberOf(f.type, v); return n === null ? "" : String(n); }
    case "slider": { const n = numberOf(f.type, v); const { min, max } = sliderOf(f); return n === null ? "" : String(Math.min(max, Math.max(min, n))); }
    // a date still being typed ("0002-01-15") stays as it is
    case "date": return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : readDate(v)?.day ?? "";
    case "datetime": { if (/^\d{4}-\d{2}-\d{2}t\d{2}:\d{2}/i.test(v)) return v.slice(0, 16); const d = readDate(v); return d ? `${d.day}T${d.time || "00:00"}` : ""; }
    case "month": return readDate(v)?.day.slice(0, 7) ?? "";
    case "week": { if (/^0\d{3}-\d{2}-\d{2}$/.test(v)) return v; const d = readDate(v); return d ? mondayOf(d.day) : ""; }
    case "time": return readTime(v);
    case "phone": {
      const d = v.replace(/\D/g, "").replace(/^(0091|91|0)(?=[6-9]\d{9}$)/, "");
      return d.length < 8 ? v : v.startsWith("+") && d.length > 10 ? `+${d}` : d;
    }
    case "email": return v.toLowerCase();
    case "link": return /^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`;
    case "color": { const x = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(v)?.[1].toLowerCase(); return !x ? v : `#${x.length === 3 ? [...x].map((c) => c + c).join("") : x}`; }
    case "file": return v.includes("|") ? v : "";
    default: return v;
  }
}
/** a Yes / No is never "missing": not ticked simply means No */
export const isFilled = (f: FieldShape, raw: string) => isYesNo(f) || cleanValue(f, raw) !== "";

/** what is wrong with a typed value, in words ("" = fine) */
export function badValue(f: FieldShape, raw: string): string {
  const v = raw.trim();
  if (!v || isYesNo(f)) return "";
  const c = cleanValue(f, v);
  switch (f.type) {
    case "email": return EMAIL.test(c) ? "" : "Check the email";
    case "phone": return /^\+?\d{8,13}$/.test(c) ? "" : "Enter the full phone number";
    case "link": return safeLink(c) ? "" : "Enter a link like https://example.com";
    case "amount": return c ? "" : "Type an amount like 85 lakh";
    case "number": case "slider": return c ? "" : "Enter a number";
    case "date": case "datetime": case "week": return c && !c.startsWith("0") ? "" : "Pick a full date";
    default: return "";
  }
}

/** The value as people read it: "₹85 lakh", "15 Jan 2027", "Parking, Gym". */
export function fieldText(f: FieldShape, raw: string): string {
  const v = cleanValue(f, raw);
  if (!v) return raw.trim() || (isYesNo(f) ? "No" : "");
  switch (f.type) {
    case "checkbox": return linesOf(v).join(", ");
    case "amount": return amountText(Number(v));
    case "slider": return `${v} / ${sliderOf(f).max}`;
    case "date": return dateText(v);
    case "datetime": return v.endsWith("T00:00") ? dateText(v.slice(0, 10)) : `${dateText(v.slice(0, 10))}, ${timeText(v.slice(11))}`;
    case "month": return monthText(v);
    case "week": return weekText(v);
    case "time": return timeText(v);
    case "phone": return /^[6-9]\d{9}$/.test(v) ? `+91 ${v.slice(0, 5)} ${v.slice(5)}` : v;
    case "link": return v.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
    case "file": return v.slice(v.indexOf("|") + 1);
    default: return v;
  }
}

/** The best kind for a column of a file, from the values in it. */
export function guessField(values: string[]): { type: FieldType; options?: string[] } {
  const v = values.map((x) => x.trim()).filter(Boolean);
  const all = (ok: (x: string) => boolean) => v.length > 0 && v.every(ok);
  if (all((x) => /^(yes|no|y|n|true|false)$/i.test(x))) return { type: "toggle" };
  if (all((x) => EMAIL.test(x))) return { type: "email" };
  if (all((x) => /^(https?:\/\/|www\.)/i.test(x))) return { type: "link" };
  if (all((x) => /^[a-z]{3,9}[\s\-,]+\d{4}$/i.test(x) && !!readDate(x))) return { type: "month" };
  if (all((x) => /\d/.test(x) && !!readDate(x))) return { type: v.some((x) => readDate(x)!.time) ? "datetime" : "date" };
  if (all((x) => amountOf(x) !== null) && v.some((x) => /₹|\brs\b|\d\s*(l|lakhs?|lacs?|cr|crores?)\b/i.test(x))) return { type: "amount" };
  if (all((x) => /^(\+?91|0)?[6-9]\d{9}$/.test(x.replace(/[\s-]/g, "")))) return { type: "phone" };
  if (all((x) => /^-?[\d,]+(\.\d+)?$/.test(x))) return { type: "number" };
  const kinds = uniq(v);
  if (kinds.length > 1 && kinds.length <= 15 && kinds.length <= v.length / 2 && all((x) => x.length <= 40)) return { type: "dropdown", options: sortValues(kinds) };
  return { type: v.some((x) => x.length > 70) ? "longtext" : "text" };
}
