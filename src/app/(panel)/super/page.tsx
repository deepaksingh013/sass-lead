import Link from "next/link";
import { Page } from "@/components/shell";
import { Badge, Card, HBars, Note, Stat } from "@/components/ui";
import { CLIENTS, healthTone } from "@/lib/data";
import { PlusIcon } from "lucide-react";

const NEW_CLIENTS: [string, number][] = [["Jul", 4], ["Aug", 6], ["Sep", 7], ["Oct", 9], ["Nov", 8], ["Dec", 9]];

export default function SuperDashboard() {
  const max = Math.max(...NEW_CLIENTS.map((m) => m[1]));
  return (
    <Page title="Super Admin Dashboard" crumb="LeadPilot / Super Admin" actions={<Link className="btn primary sm" href="/super/clients?new=1"><PlusIcon size={14} /> Add client</Link>}>
      <div className="grid g6">
        <Stat label="Active clients" value="126" hint="+9 this month" hintTone="green" />
        <Stat label="Users" value="4,812" />
        <Stat label="Leads synced today" value="38,210" hint="+10%" hintTone="green" />
        <Stat label="Calls recorded today" value="1.84 L" />
        <Stat label="Transcription minutes (Dec)" value="9.6 L" hint="Sarvam" />
        <Stat label="At-risk clients" value="7" variant="warn" hint="health < 50" />
      </div>
      <div className="grid g2">
        <Card title="New clients per month"><div className="vbars">{NEW_CLIENTS.map(([m, v]) => <div key={m}><em>{v}</em><span className="b" style={{ height: `${(v / max) * 100}%` }} />{m}</div>)}</div></Card>
        <Card title="Clients by plan"><HBars suffix="" rows={[["Starter", 48], ["Growth", 61], ["Enterprise", 17]]} /><div className="mt12"><HBars rows={[["Trial → paid (90 days)", 38]]} color="#10b981" /></div></Card>
      </div>
      <Card title="Clients needing attention" right={<Link className="link small" href="/super/health">All health →</Link>} flush>
        <table className="tbl">
          <thead><tr><th>Client</th><th>Plan</th><th>Users</th><th>Health</th><th>Last active</th><th>Status</th></tr></thead>
          <tbody>{[...CLIENTS].sort((a, b) => a.health - b.health).slice(0, 5).map((c) => (
            <tr key={c.name}><td><b>{c.name}</b></td><td>{c.plan}</td><td>{c.users}</td><td><Badge tone={healthTone(c.health)}>{c.health}</Badge></td><td>{c.active}</td><td><Badge tone={c.status === "Active" ? "green" : c.status.startsWith("Trial") ? "blue" : "red"}>{c.status}</Badge></td></tr>
          ))}</tbody>
        </table>
      </Card>
      <div className="grid g3">
        <Card title="Platform"><div className="kv"><span>API uptime (30d)</span><span>99.97%</span></div><div className="kv"><span>Transcription queue</span><span>142 · ~2 min</span></div><div className="kv"><span>Airtel IQ sync</span><span>OK</span></div></Card>
        <Card title="Support"><div className="kv"><span>Open tickets</span><span>14</span></div><div className="kv"><span>Avg first reply</span><span>22 min</span></div><div className="kv"><span>Breaching SLA</span><span>2</span></div></Card>
        <Note tone="blue">Super Admin sees only aggregate usage — never customer phone numbers, recordings or transcripts unless a client grants support access.</Note>
      </div>
    </Page>
  );
}
