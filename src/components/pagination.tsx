"use client";

import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "lucide-react";
import { Select } from "./select";

/** Page numbers with dots: 1 … 4 5 6 … 20 (always first, last, and one on each side of the current page). */
export function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i);
  const out: (number | "…")[] = [0];
  const from = Math.max(1, Math.min(page - 1, pages - 5));
  const to = Math.min(pages - 2, Math.max(page + 1, 4));
  if (from > 1) out.push("…");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < pages - 2) out.push("…");
  out.push(pages - 1);
  return out;
}

/**
 * Pagination bar. Sticks to the bottom of the screen while the table scrolls.
 * page is 0-based.
 */
export function Pagination({ page, pageSize, total, onPage, onPageSize, sizes = [10, 25, 50, 100], label, sticky = true }: {
  page: number; pageSize: number; total: number;
  onPage: (p: number) => void; onPageSize?: (n: number) => void;
  sizes?: number[]; label?: React.ReactNode; sticky?: boolean;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const p = Math.min(page, pages - 1);
  const [jump, setJump] = useState("");
  const from = total ? p * pageSize + 1 : 0;
  const to = Math.min(total, (p + 1) * pageSize);
  const go = (n: number) => onPage(Math.max(0, Math.min(pages - 1, n)));

  return (
    <div className={`pager ${sticky ? "sticky" : ""}`}>
      <div className="pager-info">
        {label && <span className="pager-label">{label}</span>}
        <span>Showing <b>{from.toLocaleString("en-IN")}–{to.toLocaleString("en-IN")}</b> of <b>{total.toLocaleString("en-IN")}</b></span>
      </div>

      {onPageSize && (
        <div className="row nowrap" style={{ gap: 8 }}>
          <span className="xs muted">Rows per page</span>
          <div style={{ width: 84 }}>
            <Select value={String(pageSize)} options={sizes.map(String)} onChange={(v) => { onPageSize(Number(v)); onPage(0); }} ariaLabel="Rows per page" />
          </div>
        </div>
      )}

      <nav className="pager-nav" aria-label="Pages">
        <button className="pg" disabled={p === 0} onClick={() => go(0)} aria-label="First page"><ChevronsLeftIcon size={15} /></button>
        <button className="pg" disabled={p === 0} onClick={() => go(p - 1)} aria-label="Previous page"><ChevronLeftIcon size={15} /></button>
        {pageList(p, pages).map((n, i) => n === "…"
          ? <span key={`d${i}`} className="pg-dots">…</span>
          : <button key={n} className={`pg ${n === p ? "on" : ""}`} aria-current={n === p ? "page" : undefined} onClick={() => go(n)}>{(n + 1).toLocaleString("en-IN")}</button>)}
        <button className="pg" disabled={p >= pages - 1} onClick={() => go(p + 1)} aria-label="Next page"><ChevronRightIcon size={15} /></button>
        <button className="pg" disabled={p >= pages - 1} onClick={() => go(pages - 1)} aria-label="Last page"><ChevronsRightIcon size={15} /></button>
      </nav>

      {pages > 7 && (
        <form className="row nowrap" style={{ gap: 6 }} onSubmit={(e) => { e.preventDefault(); const n = parseInt(jump, 10); if (n) go(n - 1); setJump(""); }}>
          <span className="xs muted">Go to</span>
          <input className="pg-jump" inputMode="numeric" value={jump} onChange={(e) => setJump(e.target.value.replace(/\D/g, ""))} placeholder={String(p + 1)} aria-label="Go to page" />
        </form>
      )}
    </div>
  );
}
