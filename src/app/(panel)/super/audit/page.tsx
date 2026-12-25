"use client";

import { useEffect, useState } from "react";
import { Page } from "@/components/shell";
import { Badge } from "@/components/ui";
import { Chips } from "@/components/interactive";
import { NoResults, SearchBox, matches } from "@/components/search";
import { SessionLog } from "@/components/support-session";
import { Pagination } from "@/components/pagination";

const LOGS: [string, string, string, string, string, "blue" | "amber" | "red" | "gray" | "violet"][] = [
  ["19 Dec, 10:52", "Super Admin", "LeadPilot", "Logged in as Acme Realty admin (support)", "Support", "amber"],
  ["19 Dec, 10:31", "Rahul Kapoor", "Acme Realty", "Exported 4,402 leads", "Export", "red"],
  ["19 Dec, 10:12", "Amit Verma", "Acme Realty", "Transferred 312 leads Neha J. → Sunita R.", "Transfer", "violet"],
  ["19 Dec, 09:58", "Super Admin", "LeadPilot", "Manual upload · 412 recordings · Acme Realty", "Upload", "blue"],
  ["19 Dec, 09:40", "Ankita Desai", "BrightPath", "Revealed customer number 98xxxx2211", "Privacy", "amber"],
  ["18 Dec, 19:02", "Super Admin", "LeadPilot", "Suspended MediCare Clinics (inactive 9 days)", "Tenant", "red"],
  ["18 Dec, 17:45", "Shreya Patil", "FinEdge Loans", "Changed role permissions · Team Leader", "Settings", "gray"],
];

export default function Audit() {
  const [f, setF] = useState<string | string[]>("All");
  const [q, setQ] = useState("");
  const shown = LOGS.filter((l) => (f === "All" || l[4] === f) && matches(q, l[1], l[2], l[3]));
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(0), [q, f]);
  const paged = shown.slice(page * pageSize, (page + 1) * pageSize);
  return (
    <Page title="Audit Logs" crumb="LeadPilot / Super Admin / Audit">
      <SessionLog />
      <div className="list-tools"><SearchBox value={q} onChange={setQ} placeholder="Search who, client or action" width={340} /><Chips options={["All", "Support", "Export", "Transfer", "Upload", "Privacy", "Tenant", "Settings"]} value={f} onChange={setF} /></div>
      <div className="card flush list-fill">
        <div className="tbl-wrap tbl-scroll">
        <table className="tbl">
          <thead><tr><th className="lv-sn">#</th><th>Time</th><th>Who</th><th>Client</th><th>Action</th><th>Type</th><th>IP</th></tr></thead>
          <tbody>{shown.length === 0 && <NoResults q={q} onClear={() => setQ("")} colSpan={7} />}{paged.map(([t, w, c, a, ty, tone], i) => <tr key={t + a}><td className="lv-sn">{page * pageSize + i + 1}</td><td className="nowrap">{t}</td><td>{w}</td><td>{c}</td><td>{a}</td><td><Badge tone={tone}>{ty}</Badge></td><td className="mono xs">103.21.x.x</td></tr>)}</tbody>
        </table>
        </div>
        {shown.length > 0 && <Pagination sticky={false} page={page} pageSize={pageSize} total={shown.length} onPage={setPage} onPageSize={setPageSize} />}
      </div>
    </Page>
  );
}
