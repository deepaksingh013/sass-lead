"use client";

import { useId, useRef, useState } from "react";

export interface Series { label: string; color: string; values: number[] }

/** Lightweight SVG line + soft-area chart. No library. One or more series share the Y scale. */
export function TrendChart({ series, labels, height = 200 }: { series: Series[]; labels: string[]; height?: number }) {
  const uid = useId().replace(/[:]/g, "");
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hi, setHi] = useState<number | null>(null);
  const W = 760, H = height, padL = 6, padR = 6, padT = 12, padB = 22;
  const n = Math.max(1, labels.length);
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  // round the top up to a nice number for the grid
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step || 1;
  const x = (i: number) => padL + (i / Math.max(1, n - 1)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - v / top) * (H - padT - padB);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((g) => top * g);
  // show at most ~7 x labels
  const everyX = Math.ceil(n / 7);

  // smooth Catmull-Rom → cubic bézier, so the line reads as a clean wave (no jagged corners)
  const line = (vals: number[]) => {
    const p = vals.map((v, i) => [x(i), y(v)] as [number, number]);
    if (p.length < 2) return p.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
    const t = 0.16;
    let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] ?? p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] ?? p2;
      const c1x = p1[0] + (p2[0] - p0[0]) * t, c1y = p1[1] + (p2[1] - p0[1]) * t;
      const c2x = p2[0] - (p3[0] - p1[0]) * t, c2y = p2[1] - (p3[1] - p1[1]) * t;
      d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  };
  const area = (vals: number[]) => `${line(vals)} L${x(n - 1).toFixed(1)} ${y(0).toFixed(1)} L${x(0).toFixed(1)} ${y(0).toFixed(1)} Z`;

  const onMove = (e: React.MouseEvent | React.TouchEvent) => {
    const el = wrapRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = "touches" in e ? e.touches[0].clientX : e.clientX;
    const fx = (cx - r.left) / Math.max(1, r.width);
    setHi(Math.max(0, Math.min(n - 1, Math.round(fx * (n - 1)))));
  };
  // tooltip position (percent of the plot) + edge-aware anchor
  const leftPct = hi == null ? 0 : (x(hi) / W) * 100;
  const topPct = hi == null ? 0 : (Math.min(...series.map((s) => y(s.values[hi] ?? 0))) / H) * 100;
  const anchor = hi == null ? "mid" : hi <= (n - 1) * 0.18 ? "start" : hi >= (n - 1) * 0.82 ? "end" : "mid";

  return (
    <div className="tc-wrap" ref={wrapRef} onMouseMove={onMove} onMouseLeave={() => setHi(null)} onTouchStart={onMove} onTouchMove={onMove} onTouchEnd={() => setHi(null)}>
      <svg className="tc-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Trend over time">
        {grid.map((g, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(g)} y2={y(g)} stroke="#eef2f6" strokeWidth={1} />
            <text x={padL} y={y(g) - 3} className="tc-yl">{compact(g)}</text>
          </g>
        ))}
        {series.map((s, si) => (
          <g key={s.label}>
            <defs>
              <linearGradient id={`g${uid}${si}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={series.length > 1 ? 0.14 : 0.2} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <path d={area(s.values)} fill={`url(#g${uid}${si})`} />
            <path d={line(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {labels.map((l, i) => (i % everyX === 0 || i === n - 1) ? <text key={i} x={x(i)} y={H - 6} className="tc-xl" textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{l}</text> : null)}
      </svg>

      {/* interactive cursor: guide line, a dot on each series, and a value card */}
      {hi != null && (
        <>
          <span className="tc-guide" style={{ left: `${leftPct}%`, top: `${(padT / H) * 100}%`, height: `${((H - padT - padB) / H) * 100}%` }} />
          {series.map((s) => (
            <span key={s.label} className="tc-dot" style={{ left: `${leftPct}%`, top: `${(y(s.values[hi] ?? 0) / H) * 100}%`, borderColor: s.color }} />
          ))}
          <div className={`tc-tip tc-${anchor}`} style={{ left: `${leftPct}%`, top: `${topPct}%` }}>
            <div className="tc-tip-h">{labels[hi]}</div>
            {series.map((s) => (
              <div key={s.label} className="tc-tip-r"><i style={{ background: s.color }} /><span className="tc-tip-l">{s.label}</span><b>{inr(s.values[hi] ?? 0)}</b></div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const compact = (n: number) => (n >= 1e5 ? `${(n / 1e5).toFixed(n % 1e5 ? 1 : 0)}L` : n >= 1000 ? `${(n / 1000).toFixed(n % 1000 ? 1 : 0)}k` : `${Math.round(n)}`);
/** Indian grouping by hand (server and browser print the same, unlike toLocaleString) */
function inr(n: number): string {
  const s = String(Math.round(n));
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}
