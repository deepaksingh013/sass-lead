"use client";

import { useMemo, type ComponentType } from "react";
import {
  BanknoteIcon, CalendarClockIcon, CalendarIcon, CircleCheckIcon, CircleDotIcon, CirclePauseIcon, CircleXIcon, ClockIcon, FileCheckIcon,
  FlameIcon, GraduationCapIcon, HomeIcon, MapPinIcon, PhoneForwardedIcon, PhoneOffIcon, StarIcon, TagIcon, ThumbsDownIcon, ThumbsUpIcon, type LucideProps,
} from "lucide-react";
import { useStatusConfig, type StatusField } from "@/lib/status-config";

export const STATUS_ICONS: Record<string, ComponentType<LucideProps>> = {
  "circle-dot": CircleDotIcon, clock: ClockIcon, "phone-forwarded": PhoneForwardedIcon, "phone-off": PhoneOffIcon, "thumbs-up": ThumbsUpIcon,
  pause: CirclePauseIcon, "thumbs-down": ThumbsDownIcon, "circle-x": CircleXIcon, "circle-check": CircleCheckIcon, calendar: CalendarIcon,
  "map-pin": MapPinIcon, home: HomeIcon, star: StarIcon, flame: FlameIcon, "file-check": FileCheckIcon, "graduation-cap": GraduationCapIcon,
  banknote: BanknoteIcon, tag: TagIcon,
};
export const StatusIcon = ({ name, ...p }: { name: string } & LucideProps) => {
  const I = STATUS_ICONS[name] ?? TagIcon;
  return <I {...p} />;
};

/** Status badge in the client's own colours and names (Setup → Call Statuses). */
export function StatusPill({ id }: { id: string }) {
  const s = useStatusConfig().statuses.find((x) => x.id === id);
  const c = s?.color ?? "#64748b";
  return <span className="badge" style={{ background: `${c}18`, color: c }}>{s?.name ?? id}</span>;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const toInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const prettyDate = (v: string) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};

export function useQuickTimes() {
  return useMemo(() => {
    const now = new Date();
    const at = (days: number, h: number) => { const d = new Date(now); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return toInput(d); };
    const inHour = new Date(now.getTime() + 3600_000); inHour.setSeconds(0, 0);
    return [
      { label: "In 1 hour", value: toInput(inHour) },
      { label: "Today 6 PM", value: at(now.getHours() >= 18 ? 1 : 0, 18) },
      { label: "Tomorrow 11 AM", value: at(1, 11) },
      { label: "Next week", value: at(7, 11) },
    ];
  }, []);
}

/** Renders one status field the way a telecaller sees it. */
export function FieldInput({ field, value, onChange }: { field: StatusField; value: string; onChange: (v: string) => void }) {
  const times = useQuickTimes();
  if (field.type === "datetime") {
    return (
      <div>
        <div className="row" style={{ gap: 6 }}>
          {times.map((t) => <button key={t.label} type="button" className={`chip ${value === t.value ? "on" : ""}`} style={{ padding: "7px 12px" }} onClick={() => onChange(t.value)}>{t.label}</button>)}
        </div>
        <div className="row mt8" style={{ gap: 10 }}>
          <CalendarClockIcon size={18} color="var(--primary)" />
          <input className="input" type="datetime-local" value={value} onChange={(e) => onChange(e.target.value)} style={{ maxWidth: 240 }} />
          {value && <b className="small" style={{ color: "var(--primary)" }}>{prettyDate(value)}</b>}
        </div>
      </div>
    );
  }
  if (field.type === "choice") {
    return (
      <div className="row" style={{ gap: 6 }}>
        {(field.options ?? []).map((o) => <button key={o} type="button" className={`chip ${value === o ? "on" : ""}`} style={{ padding: "7px 12px" }} onClick={() => onChange(value === o ? "" : o)}>{o}</button>)}
      </div>
    );
  }
  if (field.type === "yesno") {
    return (
      <div className="row" style={{ gap: 6 }}>
        {["Yes", "No"].map((o) => <button key={o} type="button" className={`chip ${value === o ? "on" : ""}`} style={{ padding: "7px 18px" }} onClick={() => onChange(value === o ? "" : o)}>{o === "Yes" ? "👍 Yes" : "👎 No"}</button>)}
      </div>
    );
  }
  return <input className="input" type={field.type === "number" ? "number" : "text"} value={value} onChange={(e) => onChange(e.target.value)} placeholder={field.type === "number" ? "0" : "Type here"} style={{ maxWidth: field.type === "number" ? 160 : undefined }} />;
}
