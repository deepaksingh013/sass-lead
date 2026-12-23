"use client";

import type { StatusCount } from "@/lib/client-stats";
import { fmt } from "@/lib/data";

const pct = (n: number, of: number) => (of ? (n / of) * 100 : 0);
export const pctText = (n: number, of: number) => { const p = pct(n, of); return p >= 10 || p === 0 ? `${Math.round(p)}%` : `${p.toFixed(1)}%`; };

/** one stacked bar + a list: every status with its count and share */
export function StatusBreakdown({ rows, total }: { rows: StatusCount[]; total: number }) {
  const list = [...rows].sort((a, b) => b.count - a.count);
  return (
    <div>
      <div className="cs-stack" role="img" aria-label="Leads by status">
        {list.filter((s) => s.count > 0).map((s) => <span key={s.id} style={{ width: `${pct(s.count, total)}%`, background: s.color }} title={`${s.name}: ${fmt(s.count)}`} />)}
      </div>
      <div className="cs-list">
        {list.map((s) => (
          <div key={s.id} className="cs-row">
            <span className="cs-dot" style={{ background: s.color }} />
            <span className="cs-name">{s.name}</span>
            <b className="cs-n">{fmt(s.count)}</b>
            <span className="cs-p">{pctText(s.count, total)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** label · bar · number */
export function NumBars({ rows, color = "var(--primary-2)" }: { rows: [string, number][]; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  const total = rows.reduce((a, r) => a + r[1], 0);
  return (
    <div className="cs-bars">
      {rows.map(([k, v]) => (
        <div key={k} className="cs-bar">
          <span className="cs-bl">{k}</span>
          <span className="cs-track"><span style={{ width: `${(v / max) * 100}%`, background: color }} /></span>
          <b>{fmt(v)}</b><span className="cs-p">{pctText(v, total)}</span>
        </div>
      ))}
    </div>
  );
}

export function Tile({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "red" | "green" | "blue" }) {
  return (
    <div className={`card cs-tile ${tone ?? ""}`}>
      <span className="cs-tl">{label}</span>
      <b className="cs-tv">{value}</b>
      {sub && <span className="cs-ts">{sub}</span>}
    </div>
  );
}
