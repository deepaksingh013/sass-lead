"use client";

import { SearchIcon, XIcon } from "lucide-react";

/** Same search box everywhere: icon, placeholder, clear (×) button, Esc to clear. */
export function SearchBox({ value, onChange, placeholder = "Search…", width, autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; width?: number | string; autoFocus?: boolean }) {
  return (
    <label className="sbox" style={width ? { width, flex: "none" } : undefined}>
      <SearchIcon size={15} />
      <input value={value} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === "Escape" && onChange("")} placeholder={placeholder} aria-label={placeholder} />
      {value && <button type="button" aria-label="Clear search" onClick={() => onChange("")}><XIcon size={14} /></button>}
    </label>
  );
}

/** True when every word of the query appears in one of the fields (case, spaces and +91 ignored). */
export function matches(q: string, ...fields: (string | number | null | undefined)[]) {
  const norm = (s: string) => s.toLowerCase().replace(/\+91|\s|-/g, "");
  const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = fields.filter((f) => f != null).map(String).join(" ").toLowerCase();
  const flat = norm(hay);
  return words.every((w) => hay.includes(w) || flat.includes(norm(w)));
}

/** Friendly "nothing found" row for tables and lists. */
export function NoResults({ q, onClear, colSpan }: { q: string; onClear: () => void; colSpan?: number }) {
  const body = (
    <div style={{ padding: "28px 12px", textAlign: "center" }}>
      <div className="small b">Nothing matches “{q}”</div>
      <button className="link small" onClick={onClear}>Clear search</button>
    </div>
  );
  return colSpan ? <tr><td colSpan={colSpan}>{body}</td></tr> : body;
}
