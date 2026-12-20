"use client";

import Link from "next/link";
import { useState } from "react";
import { Page } from "@/components/shell";
import { Avatar, Badge, Card, HBars, Note, Stat } from "@/components/ui";
import { useSelection, useToast } from "@/components/interactive";
import { MessageCircleIcon, PhoneIcon } from "lucide-react";
import { NoResults, SearchBox, matches } from "@/components/search";
import { Select } from "@/components/select";

const ROWS = [
  ["o1", "Pooja Shah", "Call Back", "Arjun Das", "2 days", "red"], ["o2", "Irfan Ali", "Site Visit", "Rohit Nair", "3 days", "red"],
  ["o3", "Kavya N.", "Interested", "Arjun Das", "1 day", "amber"], ["o4", "Deepak Singh", "Call Back", "Rohit Nair", "5 hrs", "amber"],
  ["o5", "Meera Joshi", "Follow-up", "Sneha Iyer", "3 hrs", "amber"], ["o6", "Sanjay P.", "Interested", "Rohit Nair", "4 days", "red"],
] as const;

export default function Overdue() {
  const toast = useToast();
  const sel = useSelection();
  const [rows, setRows] = useState<readonly (typeof ROWS)[number][]>(ROWS);
  const [q, setQ] = useState("");
  const shown = rows.filter((r) => matches(q, r[1], r[2], r[3]));
  return (
    <Page title="Overdue Follow-ups" crumb="Acme Realty / Leads / Overdue">
      <div className="grid g4">
        <Stat label="Overdue now" value={rows.length + 32} variant="warn" />
        <Stat label="Hot leads overdue" value="9" hint="Interested / Site visit" hintTone="red" />
        <Stat label="Avg delay" value="1.6 days" />
        <Stat label="Auto-reassigned today" value="5" hint="after 48 hrs" />
      </div>
      <div className="grid g2">
        <Card title="Overdue by agent"><HBars suffix="" rows={[["Rohit Nair", 14], ["Arjun Das", 11], ["Sneha Iyer", 5], ["Priya Sharma", 2], ["Fatima Khan", 1]]} color="#ef4444" /></Card>
        <Card title="Overdue by age"><HBars suffix="" rows={[["< 6 hrs", 12], ["6–24 hrs", 9], ["1–2 days", 8], ["2–7 days", 6], ["> 7 days", 3]]} color="#f59e0b" /></Card>
      </div>
      <div className="list-tools"><SearchBox value={q} onChange={setQ} placeholder="Search overdue by lead, owner or status" /></div>
      {sel.size > 0 && (
        <div className="bulkbar"><b>{sel.size} selected</b>
          <Select options={["Reassign to: Karan Mehta", "Fatima Khan"]} style={{ width: 200 }} />
          <button className="btn primary sm" onClick={() => { const n = sel.size; setRows(rows.filter((r) => !sel.has(r[0]))); sel.clear(); toast({ title: `${n} follow-ups reassigned to Karan`, actions: [{ label: "Undo", light: true, onClick: () => setRows(ROWS) }] }); }}>Reassign</button>
          <button className="btn sm" onClick={() => { toast({ title: `Reminder sent to ${sel.size} owners` }); sel.clear(); }}>Nudge owners</button>
        </div>
      )}
      <div className="card flush">
        <table className="tbl">
          <thead><tr><th><input type="checkbox" className="cb" checked={sel.size === rows.length && rows.length > 0} onChange={(e) => sel.setAll(rows.map((r) => r[0]), e.target.checked)} /></th><th>Lead</th><th>Status</th><th>Owner</th><th>Overdue by</th><th /></tr></thead>
          <tbody>{shown.length === 0 && <NoResults q={q} onClear={() => setQ("")} colSpan={6} />}{shown.map(([id, n, s, o, d, t]) => (
            <tr key={id} className={sel.has(id) ? "sel" : ""}><td><input type="checkbox" className="cb" checked={sel.has(id)} onChange={() => sel.toggle(id)} /></td><td><b>{n}</b></td><td>{s}</td><td><div className="row nowrap"><Avatar name={o} size="sm" />{o}</div></td><td><Badge tone={t}>{d}</Badge></td>
              <td><Link href="/whatsapp" className="btn xs"><MessageCircleIcon size={14} /> WhatsApp</Link></td></tr>
          ))}</tbody>
        </table>
      </div>
      <Note>Rule: follow-up overdue 24 hrs → TL alerted · 48 hrs → auto-reassigned to the agent with least pending. Change in Setup → Automations.</Note>
    </Page>
  );
}
