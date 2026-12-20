"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Bar, Card, Note, Stat } from "@/components/ui";
import { CLIENTS, healthTone } from "@/lib/data";
import { NoResults, SearchBox, matches } from "@/components/search";

const SIG: Record<string, [number, number, number, number, string]> = {
  "Acme Realty Pvt Ltd": [96, 94, 88, 90, "—"], "BrightPath Education": [90, 92, 81, 86, "—"], "Nova Insurance": [74, 70, 66, 72, "Recorder off on 6 phones"],
  "UrbanNest Interiors": [40, 0, 52, 60, "No recording set up"], "FinEdge Loans": [93, 90, 85, 92, "—"], "Skyline Motors": [30, 22, 41, 58, "Logins dropped 70%"],
  "MediCare Clinics": [12, 0, 30, 40, "No login 9 days"], "GreenLeaf Solar": [88, 84, 80, 82, "—"],
};

export default function Health() {
  const [q, setQ] = useState("");
  return (
    <Page title="Client Health" crumb="LeadPilot / Super Admin / Client Health">
      <div className="grid g4">
        <Stat label="Healthy (70+)" value="98" hintTone="green" hint="78%" />
        <Stat label="Watch (50–69)" value="21" hintTone="amber" hint="17%" />
        <Stat label="At risk (< 50)" value="7" variant="warn" />
        <Stat label="Churned (90 days)" value="3" />
      </div>
      <div className="list-tools"><SearchBox value={q} onChange={setQ} placeholder="Search client or plan" width={320} /></div>
      <Card title="Health score = logins + recording coverage + follow-up discipline + usage" flush>
        <table className="tbl">
          <thead><tr><th>Client</th><th>Score</th><th>Daily logins</th><th>Recording coverage</th><th>Follow-ups on time</th><th>Usage</th><th>Signal</th></tr></thead>
          <tbody>{[...CLIENTS].filter((c) => matches(q, c.name, c.plan)).sort((a, b) => a.health - b.health).map((c) => {
            const [l, r, f, b, s] = SIG[c.name];
            const cell = (v: number) => <td style={{ width: 130 }}><div className="row nowrap"><Bar pct={v} color={v < 50 ? "#ef4444" : v < 70 ? "#f59e0b" : "#10b981"} /><span className="xs">{v}%</span></div></td>;
            return <tr key={c.name}><td><b>{c.name}</b><div className="sub">{c.plan}</div></td><td><Badge tone={healthTone(c.health)}>{c.health}</Badge></td>{cell(l)}{cell(r)}{cell(f)}{cell(b)}<td className="small">{s === "—" ? <span className="muted">—</span> : <span style={{ color: "var(--red)" }}>{s}</span>}</td></tr>;
          })}</tbody>
        </table>
      </Card>
      <Note tone="blue">At-risk clients are auto-assigned to a Customer Success manager with a playbook (setup call, training, recording fix).</Note>
    </Page>
  );
}
