import Link from "next/link";
import { Page } from "@/components/shell";
import { Badge, Bar, Card, HBars, Stat } from "@/components/ui";

import { AGENTS } from "@/lib/data";
import { ChevronDownIcon } from "lucide-react";

const STATUS_COUNTS: [string, number][] = [["New", 8120], ["Interested", 6240], ["Call Back", 5410], ["Not Reachable", 9870], ["Site Visit Fixed", 2310], ["Not Interested", 7980], ["Converted", 1946]];
const TONES = ["blue", "green", "amber", "gray", "violet", "red", "teal"] as const;

export default function Dashboard() {
  return (
    <Page title="Dashboard">
      <div className="row">
        <button className="btn sm">This Month <ChevronDownIcon size={14} /></button><button className="btn sm">All Teams <ChevronDownIcon size={14} /></button><button className="btn sm">Facebook + Instagram <ChevronDownIcon size={14} /></button><button className="btn sm">Export</button>
        <div className="note amber ml-auto" style={{ padding: "6px 12px" }}>Setup 6/8 done — connect mobile app for field team <Link href="/setup/checklist" className="link">Finish setup →</Link></div>
      </div>
      <div className="note violet row nowrap" style={{ gap: 16 }}>
        <b className="violet nowrap-text">Today</b>
        <span>312 new leads, 91% called within 5 min. <b className="violet">9 hot leads</b> have no visit date. Arjun &amp; Rohit have 25 overdue between them. The Instagram “Skyline Price Sheet” form brought the most leads this week.</span>
        <Link href="/overdue" className="btn primary sm">Fix now</Link>
      </div>
      <div className="grid g6">
        <Stat label="Total Leads" value="48,210" hint="+6.4% vs last month" hintTone="green" />
        <Stat label="New Today" value="312" hint="+41 vs yesterday" hintTone="green" />
        <Stat label="Called in 5 min" value="91%" hint="avg first call 4m 12s" hintTone="green" />
        <Stat label="Site Visits (week)" value="14" hint="78% show-up" hintTone="green" />
        <Stat label="Bookings (month)" value="1,946" hint="4.0% of leads" hintTone="green" />
        <Stat label="Overdue follow-ups" value="38" hint="hot leads stuck" hintTone="red" variant="warn" />
      </div>
      <div className="grid main-side">
        <Card title="Team Performance" sub="click a name to see their day" right={<Link href="/reports" className="link small">View all →</Link>}>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Agent</th><th>Team Lead</th><th>Assigned</th><th>Calls</th><th>Converted</th><th>Overdue</th><th>Avg First Call</th><th style={{ width: 150 }}>Target</th></tr></thead>
              <tbody>
                {AGENTS.map((a) => (
                  <tr key={a.name}>
                    <td className="b"><Link href="/my-day">{a.name}</Link></td><td>{a.team}</td><td>{a.assigned.toLocaleString("en-IN")}</td><td>{a.totalCalls.toLocaleString("en-IN")}</td><td>{a.converted}</td>
                    <td className={a.overdue > 4 ? "red" : ""}>{a.overdue}</td>
                    <td>{a.overdue > 10 ? <Badge tone="red">{a.firstCall}</Badge> : a.firstCall}</td>
                    <td><div className="row nowrap"><Bar pct={a.target} color={a.target > 70 ? "#16a34a" : a.target > 50 ? "#f59e0b" : "#ef4444"} /><span className="small">{a.target}%</span></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid g2 mt16">
            <div>
              <h3 style={{ fontSize: 14, marginBottom: 8 }}>Funnel this month</h3>
              <HBars suffix="" rows={[["Leads", 48210], ["Contacted", 33098], ["Interested", 9180], ["Site visit", 2837], ["Booked", 1946]]} />
            </div>
            <div>
              <h3 style={{ fontSize: 14, marginBottom: 8 }}>Best Meta campaign this week</h3>
              <table className="tbl">
                <thead><tr><th>Campaign</th><th>Leads</th><th>Conversion</th></tr></thead>
                <tbody>
                  <tr><td>Site Visit Booking (FB)</td><td>612</td><td><Badge tone="green">6.2%</Badge></td></tr>
                  <tr><td>Skyline Price Sheet (IG)</td><td>1,406</td><td><Badge tone="green">4.1%</Badge></td></tr>
                  <tr><td>2BHK Andheri (FB)</td><td>1,842</td><td><Badge tone="amber">3.4%</Badge></td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </Card>
        <div className="col">
          <Card title="Needs your action">
            {([[9, "Hot leads without a visit date", "Open", "/leads", "red"], [124, "Unassigned leads", "Assign", "/leads?open=assign-many", "red"], [7, "Status changed without a call", "Listen", "/calls", "amber"], [4, "WhatsApp chats waiting > 30 min", "Open", "/whatsapp", "amber"], [1, "Agent phone not recording (Rohit)", "Fix", "/setup/calling", "gray"]] as const).map(([n, t, a, href, tone]) => (
              <div className="list-row" key={t}><Badge tone={tone}>{n}</Badge><span style={{ flex: 1 }}>{t}</span><Link href={href} className="btn sm">{a}</Link></div>
            ))}
          </Card>
          <Card title="Leads by Call Status">
            {STATUS_COUNTS.map(([s, n], i) => (
              <div className="kv" key={s}><Badge tone={TONES[i]}>{s}</Badge><span>{n.toLocaleString("en-IN")}</span></div>
            ))}
          </Card>
        </div>
      </div>
    </Page>
  );
}
