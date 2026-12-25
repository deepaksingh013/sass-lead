"use client";

import { useState } from "react";
import { CalendarClockIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Select } from "./select";
import { TODAY } from "@/lib/field-types";
import { followUpFrom } from "@/lib/follow-ups";

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const clock = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`; };
// every half hour of a working day; any other saved time is added to the list
const TIMES = Array.from({ length: 31 }, (_, i) => `${pad(7 + Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`);

/** Calendar with a time under it. Past days can be picked too (they show as overdue). value: "2026-12-22T11:00" or "" */
export function DateTimePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [day, rawTime] = value ? value.split("T") : ["", ""];
  const time = (rawTime || "11:00").slice(0, 5);
  const [shown, setShown] = useState(() => (day || TODAY).slice(0, 7));
  const [seen, setSeen] = useState(day);
  // a quick button moved the date: show its month
  if (day !== seen) { setSeen(day); if (day) setShown(day.slice(0, 7)); }
  const [y, m] = shown.split("-").map(Number);
  const move = (n: number) => setShown(iso(new Date(y, m - 1 + n, 1)).slice(0, 7));
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const cells = Array.from({ length: 42 }, (_, i) => new Date(y, m - 1, 1 - lead + i));
  const f = followUpFrom(value);
  return (
    <div className="dtp">
      <div className="dtp-h">
        <button type="button" className="dtp-nav" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeftIcon size={16} /></button>
        <b>{new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b>
        <button type="button" className="dtp-nav" aria-label="Next month" onClick={() => move(1)}><ChevronRightIcon size={16} /></button>
      </div>
      <div className="dtp-grid">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d} className="dtp-wd">{d}</span>)}
        {cells.map((d) => {
          const id = iso(d);
          return (
            <button key={id} type="button" aria-pressed={id === day} aria-current={id === TODAY ? "date" : undefined} aria-label={d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
              className={`dtp-d ${d.getMonth() !== m - 1 ? "out" : ""} ${id < TODAY ? "past" : ""} ${id === TODAY ? "today" : ""} ${id === day ? "on" : ""}`} onClick={() => onChange(`${id}T${time}`)}>{d.getDate()}</button>
          );
        })}
      </div>
      <div className="dtp-t">
        <span className="small muted">Time</span>
        <Select value={time} ariaLabel="Time" onChange={(t) => onChange(`${day || TODAY}T${t}`)} options={(TIMES.includes(time) ? TIMES : [...TIMES, time].sort()).map((t) => ({ value: t, label: clock(t) }))} />
      </div>
      <div className={`dtp-say ${f?.overdue ? "late" : f ? "ok" : ""}`}><CalendarClockIcon size={14} />{f ? <span><b>{f.when}</b>{f.overdue && " · already past, will show as Overdue"}</span> : "Pick a day"}</div>
    </div>
  );
}
