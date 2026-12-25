"use client";

import { useRef, useState } from "react";
import { AlarmClockIcon, CalendarClockIcon, CheckIcon, PlusIcon } from "lucide-react";
import { useToast } from "./interactive";
import { DateTimePicker } from "./date-time";
import { Pop } from "./pop";
import { useQuickTimes } from "./status-fields";
import { followUpFrom, followUpInput, setFollowUp, useFollowUps } from "@/lib/follow-ups";

/** The next follow-up of a lead. Click to add, change or remove it. */
export function FollowUpButton({ lead }: { lead: { id: string; name: string } }) {
  const now = useFollowUps()[lead.id];
  const toast = useToast();
  const times = useQuickTimes();
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const picked = followUpFrom(value);
  const save = (input: string) => {
    const f = input ? followUpFrom(input) : null, before = now ?? null;
    setFollowUp(lead.id, f); setOpen(false);
    toast({ title: f ? `Follow-up set: ${f.when}` : "Follow-up removed", sub: lead.name, actions: [{ label: "Undo", light: true, onClick: () => setFollowUp(lead.id, before) }] });
  };
  return (
    <>
      <button ref={btn} type="button" className={now ? `lv-when fub ${now.overdue ? "late" : now.today ? "today" : ""}` : "fub fub-add"} title={now ? "Change follow-up" : undefined} aria-label={`${now ? `Follow-up ${now.when}, change` : "Add follow-up"}: ${lead.name}`}
        onClick={() => { setValue(now ? followUpInput(now) : ""); setOpen(!open); }}>
        {now ? <>{now.overdue ? <AlarmClockIcon size={13} /> : <CalendarClockIcon size={13} />}{now.when}</> : <><PlusIcon size={13} /> Add follow-up</>}
      </button>
      <Pop anchor={btn} open={open} onClose={() => setOpen(false)} width={290} height={470}>
        <div className="fub-pop">
          <b className="small">When to call {lead.name.split(" ")[0]}?</b>
          <div className="fub-quick">{times.map((t) => <button key={t.label} type="button" className="chip" onClick={() => save(t.value)}>{t.label}</button>)}</div>
          <DateTimePicker value={value} onChange={setValue} />
          <div className="row" style={{ gap: 6 }}>
            {now && <button type="button" className="btn sm ghost" style={{ color: "var(--red)" }} onClick={() => save("")}>Remove</button>}
            <button type="button" className="btn sm primary ml-auto" disabled={!picked} onClick={() => save(value)}><CheckIcon size={13} /> Save</button>
          </div>
        </div>
      </Pop>
    </>
  );
}
