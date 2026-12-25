"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Building2Icon, ExternalLinkIcon, FileSpreadsheetIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Card, Stat } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { NoResults, SearchBox, matches } from "@/components/search";
import { Pagination } from "@/components/pagination";
import { REQUEST_STATUSES, updateSetupRequest, useSetupRequests, type RequestStatus } from "@/lib/setup-requests";
import { downloadXlsx } from "@/lib/xlsx";
import { dateTimeText } from "@/lib/when";

/** demo clock: 20 Dec 2026, 3 PM */
const NOW = new Date(2026, 11, 20, 15).getTime();
const when = dateTimeText;

export default function SetupRequests() {
  const toast = useToast();
  const all = useSetupRequests();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | RequestStatus>("all");
  const [size, setSize] = useState("any");
  const [source, setSource] = useState("any");

  const rows = useMemo(() => all.filter((r) =>
    (status === "all" || r.status === status) && (size === "any" || r.size === size) && (source === "any" || r.source === source)
    && matches(q, r.name, r.company, r.phone, r.note)), [all, q, status, size, source]);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(0), [q, status, size, source]);
  const paged = rows.slice(page * pageSize, (page + 1) * pageSize);

  const count = (s: RequestStatus) => all.filter((r) => r.status === s).length;
  const week = all.filter((r) => NOW - new Date(r.at).getTime() < 7 * 864e5).length;
  const won = count("Won");
  const closed = won + count("Not interested");

  const exportExcel = () => {
    downloadXlsx(`setup-requests-${new Date().toISOString().slice(0, 10)}`, "Setup requests",
      ["Received", "Name", "Company", "Phone", "Team size", "Leads come from", "Sent from page", "Status", "Note"],
      rows.map((r) => [when(r.at), r.name, r.company, r.phone, r.size, r.source, r.page, r.status, r.note]));
    toast({ title: "Excel downloaded", sub: `${rows.length} request${rows.length === 1 ? "" : "s"} exported` });
  };

  return (
    <Page title="Setup Requests" count={all.length} crumb="LeadPilot / Super Admin / Setup Requests"
      actions={<>
        <Link className="btn sm ghost" href="/landing/contact" target="_blank"><ExternalLinkIcon size={14} /> Open website form</Link>
        <button className="btn sm primary" onClick={exportExcel} disabled={!rows.length}><FileSpreadsheetIcon size={14} /> Export Excel</button>
      </>}>
      <div className="grid g5">
        <Stat label="Total requests" value={all.length} hint="from the website form" />
        <Stat label="New · not contacted" value={count("New")} hint={count("New") ? "call them today" : "all done"} hintTone={count("New") ? "red" : "green"} variant={count("New") ? "warn" : undefined} />
        <Stat label="This week" value={week} hint="last 7 days" />
        <Stat label="Demo given" value={count("Demo given")} hint="waiting for decision" hintTone="amber" />
        <Stat label="Won" value={won} hint={closed ? `${Math.round((won / closed) * 100)}% of closed requests` : "none closed yet"} hintTone="green" />
      </div>

      <Card flush>
        <div className="row rq-bar">
          <SearchBox value={q} onChange={setQ} placeholder="Search name, company, phone" width={250} />
          <div className="seg">
            <button className={status === "all" ? "on" : ""} onClick={() => setStatus("all")}>All {all.length}</button>
            {REQUEST_STATUSES.map((s) => <button key={s} className={status === s ? "on" : ""} onClick={() => setStatus(s)}>{s} {count(s)}</button>)}
          </div>
          <div style={{ width: 140 }}><Select value={size} onChange={setSize} options={[{ value: "any", label: "Any team size" }, "1–10", "11–50", "51–150", "150+"]} /></div>
          <div style={{ width: 150 }}><Select value={source} onChange={setSource} options={[{ value: "any", label: "Any lead source" }, "Meta ads", "Excel / other", "Both"]} /></div>
          <span className="xs muted ml-auto">Showing {rows.length} of {all.length}</span>
        </div>
        <div className="tbl-wrap tbl-scroll">
          <table className="tbl rq-tbl">
            <thead><tr><th className="lv-sn">#</th><th>Received</th><th>Name</th><th>Company</th><th>Phone</th><th>Team</th><th>Leads from</th><th style={{ width: 128 }}>Status</th><th>Note</th><th /></tr></thead>
            <tbody>
              {paged.map((r, i) => (
                <tr key={r.id} className={r.status === "New" ? "rq-new" : ""}>
                  <td className="lv-sn">{page * pageSize + i + 1}</td>
                  <td className="small">{when(r.at)}<div className="xs muted">via {r.page} page</div></td>
                  <td><b>{r.name}</b></td>
                  <td>{r.company}</td>
                  <td className="mono small nowrap">{r.phone}</td>
                  <td>{r.size}</td>
                  <td>{r.source}</td>
                  <td>
                    <Select value={r.status} ariaLabel="Status" onChange={(v) => { updateSetupRequest(r.id, { status: v as RequestStatus }); toast({ title: `${r.company}: ${v}` }); }}
                      options={REQUEST_STATUSES.map((s) => ({ value: s, label: s }))} />
                  </td>
                  <td><input key={r.note} className="input rq-note" defaultValue={r.note} placeholder="Add a note…" onBlur={(e) => e.target.value !== r.note && updateSetupRequest(r.id, { note: e.target.value.trim() })} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} /></td>
                  <td>{r.status === "Won" ? <Link className="btn xs soft nowrap" title="Add as a client" href="/super/clients"><Building2Icon size={12} /> Client</Link> : null}</td>
                </tr>
              ))}
              {!rows.length && <NoResults q={q || "these filters"} colSpan={10} onClear={() => { setQ(""); setStatus("all"); setSize("any"); setSource("any"); }} />}
            </tbody>
          </table>
        </div>
        {rows.length > 0 && <Pagination sticky={false} page={page} pageSize={pageSize} total={rows.length} onPage={setPage} onPageSize={setPageSize} />}
      </Card>
    </Page>
  );
}
