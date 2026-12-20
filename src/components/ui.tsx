import type { ReactNode } from "react";
import Link from "next/link";
import { statusById, initials as toInitials, type Tone, type TLine } from "@/lib/data";
import { PlayIcon } from "lucide-react";

export function Card({ title, sub, right, children, className = "", flush = false, style }: {
  title?: ReactNode; sub?: ReactNode; right?: ReactNode; children?: ReactNode; className?: string; flush?: boolean; style?: React.CSSProperties;
}) {
  return (
    <section className={`card ${flush ? "flush" : ""} ${className}`} style={style}>
      {(title || right) && (
        <div className="card-h">
          {title && <h3>{title}</h3>}
          {sub && <span className="sub">{sub}</span>}
          {right && <div className="right">{right}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, hintTone, variant }: {
  label: string; value: ReactNode; hint?: ReactNode; hintTone?: "green" | "red" | "amber" | "muted"; variant?: "warn" | "blue";
}) {
  return (
    <div className={`card stat ${variant ?? ""}`}>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {hint && <div className={`hint ${hintTone ?? "muted"}`}>{hint}</div>}
    </div>
  );
}

export function Badge({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge t-${tone}`}>{children}</span>;
}

export function StatusBadge({ id }: { id: string }) {
  const s = statusById(id);
  return <Badge tone={s.tone}>{s.name}</Badge>;
}

export function StatusDot({ color }: { color: string }) {
  return <span className="dot" style={{ background: color }} />;
}

export function Avatar({ name, size, tone }: { name: string; size?: "sm" | "lg"; tone?: "green" }) {
  return <span className={`avatar ${size ?? ""} ${tone ?? ""}`}>{name.length <= 2 ? name : toInitials(name)}</span>;
}

export function Bar({ pct, color }: { pct: number; color?: string }) {
  return (
    <div className="bar">
      <span style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }} />
    </div>
  );
}

export function HBars({ rows, color, suffix = "%", max }: { rows: [string, number][]; color?: string; suffix?: string; max?: number }) {
  const m = max ?? Math.max(...rows.map((r) => r[1]));
  return (
    <div>
      {rows.map(([label, v]) => (
        <div className="hbar-row" key={label}>
          <span>{label}</span>
          <Bar pct={(v / m) * 100} color={color} />
          <span className="v">{typeof v === "number" && suffix === "" ? v.toLocaleString("en-IN") : `${v}${suffix}`}</span>
        </div>
      ))}
    </div>
  );
}

export function KV({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <div>
      {rows.map(([k, v], i) => (
        <div className="kv" key={i}>
          <span>{k}</span>
          <span>{v}</span>
        </div>
      ))}
    </div>
  );
}

export function Note({ tone = "amber", children }: { tone?: "amber" | "green" | "blue" | "violet" | "red"; children: ReactNode }) {
  return <div className={`note ${tone}`}>{children}</div>;
}

export function Steps({ items, done = 0, current }: { items: string[]; done?: number; current?: number }) {
  return (
    <div className="steps">
      {items.map((s, i) => (
        <span key={s} className="row nowrap" style={{ gap: 8 }}>
          <span className={`step ${i < done ? "done" : i === (current ?? done) ? "cur" : ""}`}>
            {i < done ? "✓ " : ""}
            {i + 1} {s}
          </span>
          {i < items.length - 1 && <span className="faint">→</span>}
        </span>
      ))}
    </div>
  );
}

/** Renders inline markup: [[yellow]] {{green}} ((orange)) <<blue>> */
export function Marked({ text }: { text: string }) {
  const parts = text.split(/(\[\[.*?\]\]|\{\{.*?\}\}|\(\(.*?\)\)|<<.*?>>)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("[[")) return <mark key={i}>{p.slice(2, -2)}</mark>;
        if (p.startsWith("{{")) return <mark key={i} className="g"><b>{p.slice(2, -2)}</b></mark>;
        if (p.startsWith("((")) return <mark key={i} className="o"><b>{p.slice(2, -2)}</b></mark>;
        if (p.startsWith("<<")) return <mark key={i} className="b"><b>{p.slice(2, -2)}</b></mark>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

export function Transcript({ lines, agentInitial = "P", custInitial = "C" }: { lines: TLine[]; agentInitial?: string; custInitial?: string }) {
  return (
    <div className="col" style={{ gap: 4 }}>
      {lines.map((l, i) => (
        <div key={i} className={`tline ${l.who === "customer" ? "cust" : ""}`}>
          <Avatar name={l.who === "agent" ? agentInitial : custInitial} size="sm" tone={l.who === "customer" ? "green" : undefined} />
          <div>
            <div className="who">
              {l.who === "agent" ? (l.name.includes("Agent") ? l.name : `Agent · ${l.name}`) : l.name === "Customer" ? "Customer" : `Customer · ${l.name}`}
              <span className="t"> · {l.t} ▶</span>
            </div>
            <div style={{ marginTop: 2 }}><Marked text={l.text} /></div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Phone({ children, caption, sub, time = "7:02", header }: { children: ReactNode; caption?: string; sub?: string; time?: string; header?: ReactNode }) {
  return (
    <div>
      <div className="phone">
        <div className="phone-status"><span>{time}</span><span>▮▮▮ 5G ▭</span></div>
        {header}
        <div className="phone-body">{children}</div>
      </div>
      {caption && (
        <div className="phone-cap">
          <b>{caption}</b>
          <span>{sub}</span>
        </div>
      )}
    </div>
  );
}

export function LinkBtn({ href, children, variant = "", size = "" }: { href: string; children: ReactNode; variant?: string; size?: string }) {
  return <Link href={href} className={`btn ${variant} ${size}`}>{children}</Link>;
}

export function RecButton({ count, onClick }: { count: number; onClick?: () => void }) {
  if (!count) return <span className="badge t-gray" style={{ border: "1px solid var(--line)" }}>No call yet</span>;
  return (
    <button className="btn soft xs" onClick={onClick}>
      <PlayIcon size={14} /> {count} recording{count > 1 ? "s" : ""}
    </button>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="muted small" style={{ padding: 20, textAlign: "center" }}>{children}</div>;
}
