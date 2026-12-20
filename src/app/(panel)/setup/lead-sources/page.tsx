"use client";

import Link from "next/link";
import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, HBars, Note, Stat } from "@/components/ui";
import { Toggle, useToast } from "@/components/interactive";
import { FlagIcon, InfinityIcon, RefreshCwIcon } from "lucide-react";

const META = "#0866ff";

type Form = { name: string; page: string; on: ("fb" | "ig")[]; today: number; active: boolean };
const FORMS: Form[] = [
  { name: "2BHK Andheri – Dec Offer", page: "Acme Realty", on: ["fb", "ig"], today: 142, active: true },
  { name: "Site Visit Booking Form", page: "Acme Realty", on: ["fb"], today: 61, active: true },
  { name: "Skyline Heights – Price Sheet", page: "Skyline Heights by Acme", on: ["ig"], today: 88, active: true },
  { name: "Skyline – NRI Enquiry", page: "Skyline Heights by Acme", on: ["fb"], today: 21, active: true },
  { name: "Diwali Campaign 2026", page: "Acme Realty", on: ["fb", "ig"], today: 0, active: false },
];

const SPEED: [string, "fb" | "ig", string, string, string, boolean][] = [
  ["Ravi Kulkarni", "fb", "10:42:01", "10:42:03", "10:45:40", true], ["Anita Rao", "ig", "10:42:01", "10:42:04", "10:47:12", true],
  ["Nikhil Bose", "ig", "10:38:15", "10:38:18", "10:51:02", true], ["Lata Menon", "fb", "10:20:44", "10:20:46", "—", false], ["Mohit Gupta", "ig", "10:12:09", "10:12:11", "10:14:30", true],
];

const Icon = ({ p }: { p: "fb" | "ig" }) => (
  <span className="avatar sm" style={{ width: 20, height: 20, fontSize: 10, color: "#fff", background: p === "fb" ? META : "linear-gradient(45deg,#f58529,#dd2a7b,#8134af)" }}>{p === "fb" ? "f" : "◎"}</span>
);

export default function LeadSources() {
  const toast = useToast();
  const [forms, setForms] = useState(FORMS);
  return (
    <Page title="Meta Lead Ads" crumb="Acme Realty / Setup / Lead Sources"
      actions={<Link className="btn primary sm" href="/import?source=facebook"><InfinityIcon size={14} /> Manage Meta sync</Link>}>
      <div className="card row" style={{ gap: 14 }}>
        <span className="avatar lg" style={{ background: META, color: "#fff", fontSize: 20 }}><InfinityIcon size={14} /></span>
        <div style={{ flex: 1 }}>
          <div className="row" style={{ gap: 8 }}><b style={{ fontSize: 16 }}>Meta (Facebook &amp; Instagram)</b><Badge tone="green">● Live</Badge></div>
          <div className="small muted">Business portfolio: Acme Realty Group · 2 Pages · 2 Instagram accounts · connected by Rahul Kapoor · token renews automatically</div>
        </div>
        <button className="btn sm" onClick={() => toast({ title: "Sync complete", sub: "No missed leads in the last 24 hours" })}><RefreshCwIcon size={14} /> Sync now</button>
        <button className="btn sm" onClick={() => toast({ title: "Test lead sent from Meta", sub: "It will appear on Leads in a few seconds" })}><FlagIcon size={14} /> Send test lead</button>
      </div>

      <div className="grid g5">
        <Stat label="Meta leads today" value={forms.reduce((a, f) => a + (f.active ? f.today : 0), 0)} hint="100% auto-captured" hintTone="green" />
        <Stat label="Lead → assigned" value="8 sec" hint="auto rules" hintTone="green" />
        <Stat label="Lead → first call" value="4m 12s" hint="target under 5 min" hintTone="green" />
        <Stat label="Not called in 30 min" value="9" hint="TLs alerted" hintTone="red" variant="warn" />
        <Stat label="Meta leads this week" value="1,942" hint="Facebook + Instagram" />
      </div>

      <div className="grid g2">
        <Card title="Instant forms syncing" sub="Turn a form off to stop pulling its leads" flush>
          <table className="tbl">
            <thead><tr><th>Form</th><th>Runs on</th><th>Today</th><th>Sync</th></tr></thead>
            <tbody>{forms.map((f, i) => (
              <tr key={f.name} style={{ opacity: f.active ? 1 : 0.55 }}>
                <td><b>{f.name}</b><div className="sub">{f.page}</div></td>
                <td><div className="row nowrap" style={{ gap: 4 }}>{f.on.map((o) => <Icon key={o} p={o} />)}</div></td>
                <td>{f.active ? f.today : "—"}</td>
                <td><Toggle on={f.active} onChange={(v) => { setForms(forms.map((x, j) => (j === i ? { ...x, active: v } : x))); toast({ title: `${f.name} ${v ? "syncing" : "paused"}` }); }} /></td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
        <div className="col">
          <Card title="Speed-to-lead · live">
            {SPEED.map(([n, p, r, a, f, ok]) => (
              <div key={n} className="list-row">
                <Icon p={p} />
                <div style={{ flex: 1 }}><b>{n}</b><div className="xs muted">Received {r} → assigned {a} → first call {f}</div></div>
                <Badge tone={ok ? "green" : "red"}>{ok ? "Called" : "42 min"}</Badge>
              </div>
            ))}
            <div className="mt8"><Note>Not called in 30 min → Team Leader notified. 60 min → re-assigned to the next available agent.</Note></div>
          </Card>
          <Card title="Leads by platform (today)">
            <HBars rows={[["Facebook", 58], ["Instagram", 42]]} color={META} />
          </Card>
        </div>
      </div>
    </Page>
  );
}
