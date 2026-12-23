"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Badge, Bar, Card, Note } from "@/components/ui";
import { Tile } from "@/components/client-stats";
import { healthTone } from "@/lib/data";
import { useClients, type Client } from "@/lib/clients";
import { SearchBox, matches } from "@/components/search";

const SIG: Record<string, [number, number, number, number, string]> = {
  "Acme Realty Pvt Ltd": [96, 94, 88, 90, "—"], "BrightPath Education": [90, 92, 81, 86, "—"], "Nova Insurance": [74, 70, 66, 72, "Recorder off on 6 phones"],
  "UrbanNest Interiors": [40, 0, 52, 60, "No recording set up"], "FinEdge Loans": [93, 90, 85, 92, "—"], "Skyline Motors": [30, 22, 41, 58, "Logins dropped 70%"],
  "MediCare Clinics": [12, 0, 30, 40, "No login 9 days"], "GreenLeaf Solar": [88, 84, 80, 82, "—"],
};
/** new clients have no history yet: show their score split evenly */
const sig = (c: Client): [number, number, number, number, string] => SIG[c.name] ?? [c.health, c.health, c.health, c.health, c.users.startsWith("0 ") ? "No users added yet" : "—"];

type F = "all" | "risk" | "watch" | "ok";
const BAND: Record<F, [string, (h: number) => boolean]> = {
  all: ["All", () => true], risk: ["At risk (< 50)", (h) => h < 50], watch: ["Watch (50–69)", (h) => h >= 50 && h < 70], ok: ["Healthy (70+)", (h) => h >= 70],
};

export default function Health() {
  const clients = useClients();
  const [q, setQ] = useState("");
  const [f, setF] = useState<F>("all");
  const n = (k: F) => clients.filter((c) => BAND[k][1](c.health)).length;
  const rows = clients.filter((c) => BAND[f][1](c.health) && matches(q, c.name, c.plan, c.industry)).sort((a, b) => a.health - b.health);
  return (
    <Page title="Client Health" crumb="LeadPilot / Super Admin / Client Health">
      <div className="cs-tiles">
        <Tile label="Healthy (70+)" value={String(n("ok"))} sub={`${Math.round((n("ok") / Math.max(1, clients.length)) * 100)}% of clients`} tone="green" />
        <Tile label="Watch (50–69)" value={String(n("watch"))} sub="Check in this week" />
        <Tile label="At risk (< 50)" value={String(n("risk"))} sub="Call them today" tone={n("risk") ? "red" : undefined} />
        <Tile label="Average score" value={String(Math.round(clients.reduce((a, c) => a + c.health, 0) / Math.max(1, clients.length)))} sub={`${clients.length} clients`} tone="blue" />
      </div>
      <div className="list-tools">
        <SearchBox value={q} onChange={setQ} placeholder="Search client, plan or industry" width={320} />
        <div className="seg">{(Object.keys(BAND) as F[]).map((k) => <button key={k} className={f === k ? "on" : ""} onClick={() => setF(k)}>{BAND[k][0]} {n(k)}</button>)}</div>
      </div>
      <Card title="Health score = logins + recording coverage + follow-up discipline + usage" flush>
        <div className="cs-scroll">
          <table className="tbl">
            <thead><tr><th>Client</th><th>Score</th><th>Daily logins</th><th>Recording coverage</th><th>Follow-ups on time</th><th>Usage</th><th>Signal</th><th /></tr></thead>
            <tbody>{rows.map((c) => {
              const [l, r, fu, b, s] = sig(c);
              const cell = (v: number) => <td style={{ width: 130 }}><div className="row nowrap"><Bar pct={v} color={v < 50 ? "#ef4444" : v < 70 ? "#f59e0b" : "#10b981"} /><span className="xs">{v}%</span></div></td>;
              return (
                <tr key={c.id}>
                  <td><Link href={`/super/clients/${c.id}`} className="cs-cname"><b>{c.name}</b><ChevronRightIcon size={13} /></Link><div className="sub">{c.plan} · {c.status}</div></td>
                  <td><Badge tone={healthTone(c.health)}>{c.health}</Badge></td>{cell(l)}{cell(r)}{cell(fu)}{cell(b)}
                  <td className="small">{s === "—" ? <span className="muted">—</span> : <span style={{ color: "var(--red)" }}>{s}</span>}</td>
                  <td><Link className="btn xs" href={`/super/clients/${c.id}`}>Details</Link></td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={8} className="muted small" style={{ textAlign: "center", padding: 18 }}>No client here.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      <Note tone="blue">At-risk clients are auto-assigned to a Customer Success manager with a playbook (setup call, training, recording fix).</Note>
    </Page>
  );
}
