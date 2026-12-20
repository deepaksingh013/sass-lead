"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Card, Note } from "@/components/ui";
import { Toggle, useToast } from "@/components/interactive";
import { CLIENTS } from "@/lib/data";

const FEATURES = ["Call recording", "Transcription", "WhatsApp API", "Multi-branch", "Manual upload", "Custom roles", "API access"];
const PLAN_ON: Record<string, number> = { Starter: 3, Growth: 6, Enterprise: 9 };

export default function Features() {
  const toast = useToast();
  const [client, setClient] = useState(CLIENTS[0].name);
  const c = CLIENTS.find((x) => x.name === client)!;
  return (
    <Page title="Client Features" crumb="LeadPilot / Super Admin / Client Features" actions={<button className="btn primary sm" onClick={() => toast({ title: `Features saved for ${client}`, sub: "Client sees changes on next refresh" })}>Save</button>}>
      <div className="grid side-main">
        <Card title="Clients" flush>
          {CLIENTS.map((x) => <div key={x.name} className="list-row" style={{ padding: "10px 14px", cursor: "pointer", background: x.name === client ? "#eef2ff" : undefined }} onClick={() => setClient(x.name)}><div style={{ flex: 1 }}><b className="small">{x.name}</b><div className="xs muted">{x.plan}</div></div></div>)}
        </Card>
        <div className="col">
          <Card title={client} sub={`${c.plan} plan · features beyond plan can be turned on as extras`}>
            <table className="tbl">
              <thead><tr><th>Feature</th><th>In plan</th><th>Enabled</th><th>Limit</th></tr></thead>
              <tbody key={client}>{FEATURES.map((f, i) => {
                const inPlan = i < PLAN_ON[c.plan];
                return <tr key={f}><td><b>{f}</b></td><td>{inPlan ? "✓" : <span className="muted">Extra</span>}</td><td><Toggle on={inPlan} onChange={(v) => toast({ title: `${f} ${v ? "enabled" : "disabled"} for ${client}` })} /></td>
                  <td className="small">{f === "Transcription" ? "20,000 min / month" : f === "Call recording" ? "Unlimited" : f === "WhatsApp API" ? "10,000 conv." : "—"}</td></tr>;
              })}</tbody>
            </table>
          </Card>
          <Note>Turning off a feature hides it for the client but keeps their data (recordings, transcripts) for 30 days.</Note>
        </div>
      </div>
    </Page>
  );
}
