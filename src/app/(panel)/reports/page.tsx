"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Avatar, Card, HBars, Stat } from "@/components/ui";
import { Chips, useToast } from "@/components/interactive";
import { AGENTS } from "@/lib/data";
import { AlarmClockIcon, DownloadIcon } from "lucide-react";
import { Select } from "@/components/select";

const DAYS: [string, number][] = [["Mon", 1210], ["Tue", 1342], ["Wed", 1188], ["Thu", 1405], ["Fri", 1381], ["Sat", 980], ["Sun", 420]];
const REPORTS = ["Agent performance", "Meta campaign & ad ROI", "Call outcomes", "Follow-up discipline", "Site visits & bookings", "Recording & transcription usage"];

export default function Reports() {
  const toast = useToast();
  const [range, setRange] = useState<string | string[]>("Last 7 days");
  const max = Math.max(...DAYS.map((d) => d[1]));
  return (
    <Page title="Reports" crumb="Acme Realty / Insights / Reports" actions={<><button className="btn sm" onClick={() => toast({ title: "Report scheduled", sub: "Every Monday 9 AM · email to admins" })}><AlarmClockIcon size={14} /> Schedule</button><button className="btn primary sm" onClick={() => toast({ title: "Export ready", sub: "reports_dec.xlsx downloaded" })}><DownloadIcon size={14} /> Export</button></>}>
      <div className="row"><Chips options={["Today", "Last 7 days", "This month", "Custom"]} value={range} onChange={setRange} /><Select options={["All branches", "Mumbai \u2013 Andheri"]} style={{ width: 200, marginLeft: "auto" }} /></div>
      <div className="grid g6">
        <Stat label="Leads" value="9,840" hint="+12%" hintTone="green" />
        <Stat label="Calls" value="7,926" hint="+8%" hintTone="green" />
        <Stat label="Connected" value="61%" />
        <Stat label="Interested" value="1,204" />
        <Stat label="Site visits" value="134" />
        <Stat label="Bookings" value="16" hint="1.6% of leads" />
      </div>
      <div className="grid g2">
        <Card title="Calls per day">
          <div className="vbars">{DAYS.map(([d, v]) => <div key={d}><em>{v}</em><span className="b" style={{ height: `${(v / max) * 100}%` }} />{d}</div>)}</div>
        </Card>
        <Card title="Lead funnel">
          <HBars suffix="" rows={[["Leads", 9840], ["Called", 8420], ["Connected", 5136], ["Interested", 1204], ["Site visit", 134], ["Booked", 16]]} />
        </Card>
        <Card title="Leads by platform (Meta)"><HBars rows={[["Facebook Feed", 41], ["Instagram Feed", 23], ["Instagram Reels", 19], ["Instagram Stories", 9], ["Facebook Marketplace", 5], ["Messenger / Audience Network", 3]]} color="#0866ff" /></Card>
        <Card title="Conversion by Meta campaign"><HBars rows={[["Site Visit Booking Form", 6.2], ["Skyline – Price Sheet (IG)", 4.1], ["2BHK Andheri – Dec Offer", 3.4], ["Skyline – NRI Enquiry", 2.6], ["Diwali Campaign 2026", 1.9]]} color="#10b981" /></Card>
      </div>
      <Card title="Agent leaderboard">
        <table className="tbl">
          <thead><tr><th>#</th><th>Agent</th><th>Calls</th><th>Talk %</th><th>Converted</th><th>First call</th><th>Overdue</th></tr></thead>
          <tbody>{[...AGENTS].sort((a, b) => b.converted - a.converted).map((a, i) => <tr key={a.name}><td>{i + 1}</td><td><div className="row nowrap"><Avatar name={a.name} size="sm" />{a.name}</div></td><td>{a.totalCalls}</td><td>{a.talk}%</td><td>{a.converted}</td><td>{a.firstCall}</td><td>{a.overdue}</td></tr>)}</tbody>
        </table>
      </Card>
      <Card title="Saved reports">
        <div className="grid g3">{REPORTS.map((r) => <button key={r} className="btn" style={{ justifyContent: "space-between" }} onClick={() => toast({ title: `${r} opened`, sub: `${range}` })}>{r} <span>→</span></button>)}</div>
      </Card>
    </Page>
  );
}
