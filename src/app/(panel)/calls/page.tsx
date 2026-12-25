"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, HBars, Stat } from "@/components/ui";
import { CALL_LOGS } from "@/lib/data";
import { PlayIcon, TriangleAlertIcon } from "lucide-react";
import { NoResults, SearchBox, matches } from "@/components/search";
import { Pagination } from "@/components/pagination";

export default function CallLogs() {
  const [only, setOnly] = useState<string>("All");
  const [q, setQ] = useState("");
  const rows = CALL_LOGS.filter((c) => (only === "All" || (only === "Has transcript" ? c.tr === "Ready" : c.rec === "flagged")) && matches(q, c.lead, c.agent, c.status, c.result, c.via));
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(0), [q, only]);
  const paged = rows.slice(page * pageSize, (page + 1) * pageSize);
  return (
    <Page title="Call Logs & Recordings" crumb="Acme Realty / Calls">
      <div className="grid g6">
        <Stat label="Calls today" value="1,284" hint="+9% vs yesterday" hintTone="green" />
        <Stat label="Connected" value="742" hint="57.8% connect rate" hintTone="green" />
        <Stat label="Avg talk time" value="2m 48s" hint="+14s" hintTone="green" />
        <Stat label="Recorded" value="92.7%" hint="1,190 calls" hintTone="green" />
        <Stat label="Transcribed" value="1,176" hint="Sarvam · avg 48 sec" hintTone="green" />
        <Stat label="Suspicious updates" value="7" hint="status without a call" hintTone="red" variant="warn" />
      </div>
      <div className="row">
        <SearchBox value={q} onChange={setQ} placeholder="Search by lead, agent, number or status" width={340} />
        {["All", "Has transcript", "Flagged only"].map((f) => <button key={f} className={`chip ${only === f ? "soft-on" : ""}`} onClick={() => setOnly(f)}>{f}</button>)}
        <button className="btn sm ml-auto">Export</button>
      </div>
      <div className="grid main-side" style={{ gridTemplateColumns: "minmax(0,1fr) 270px" }}>
        <Card title="All calls, every source" flush>
          <div className="tbl-wrap tbl-scroll">
            <table className="tbl mt8">
              <thead><tr><th className="lv-sn">#</th><th>Time</th><th>Agent</th><th>Lead</th><th>Result</th><th>Duration</th><th>Via</th><th>Status set</th><th>Recording</th><th>Transcript</th></tr></thead>
              <tbody>
                {rows.length === 0 && <NoResults q={q} onClear={() => setQ("")} colSpan={10} />}
                {paged.map((c, i) => (
                  <tr key={c.id}>
                    <td className="lv-sn">{page * pageSize + i + 1}</td>
                    <td>{c.time}</td><td>{c.agent}</td><td>{c.lead}</td>
                    <td><Badge tone={c.result === "Connected" ? "green" : c.result === "No answer" ? "gray" : "red"}>{c.result}</Badge></td>
                    <td>{c.dur}</td><td>{c.via}</td><td>{c.status}</td>
                    <td>{c.rec === "play" ? <Link href="/calls/c1" className="b"><PlayIcon size={14} /> Play</Link> : c.rec === "noaudio" ? <span className="muted">No audio</span> : c.rec === "flagged" ? <Badge tone="red"><TriangleAlertIcon size={14} /> Flagged</Badge> : c.rec === "missing" ? <Badge tone="amber">Missing</Badge> : "—"}</td>
                    <td>{c.tr === "Ready" ? <Link href="/calls/c1"><Badge tone="blue">Ready</Badge></Link> : c.tr ? <Badge tone="amber">{c.tr}</Badge> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > 0 && <Pagination sticky={false} page={page} pageSize={pageSize} total={rows.length} onPage={setPage} onPageSize={setPageSize} />}
        </Card>
        <div className="col">
          <Card title="Suspicious status updates" sub="status changed, no matching call in 10 min">
            {([["Rohit Nair", "4 flags", "red"], ["Arjun Das", "2 flags", "amber"], ["Karan Mehta", "1 flag", "amber"]] as const).map(([n, f, t]) => <div className="list-row" key={n}><b style={{ flex: 1 }}>{n}</b><Badge tone={t}>{f}</Badge></div>)}
          </Card>
          <Card title="Calls by source"><HBars rows={[["Cloud (Airtel/Tata)", 55], ["Mobile + SIM", 29], ["Desk recorder", 8], ["Call log only", 6], ["Upload", 2]]} max={100} /></Card>
        </div>
      </div>
    </Page>
  );
}
