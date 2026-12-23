"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, DownloadIcon, PencilIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Badge, Card } from "@/components/ui";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";
import { NumBars, StatusBreakdown, Tile, pctText } from "@/components/client-stats";
import { ACCESS_ITEMS, useClients } from "@/lib/clients";
import { clientStats } from "@/lib/client-stats";
import { fmt, healthTone } from "@/lib/data";
import { downloadXlsx } from "@/lib/xlsx";
import { LoginAsButton, SessionLog } from "@/components/support-session";

export function ClientDetail({ id }: { id: string }) {
  const c = useClients().find((x) => x.id === id);
  const s = useMemo(() => (c ? clientStats(c) : null), [c]);
  const [q, setQ] = useState("");
  const [branch, setBranch] = useState("All");

  if (!c || !s) {
    return (
      <Page title="Client not found" crumb="LeadPilot / Super Admin / Clients">
        <div className="card" style={{ padding: 24 }}>This client does not exist. <Link className="link" href="/super/clients">Back to clients</Link></div>
      </Page>
    );
  }
  const callers = s.callers.filter((x) => (branch === "All" || x.branch === branch) && x.name.toLowerCase().includes(q.toLowerCase().trim()));
  const seats = c.limits.seats;
  const usedSeats = s.admins + s.tls + s.callers.length;

  const exportAll = () => {
    const rows: (string | number)[][] = [
      ["Summary", "Total leads", s.leads, "", "", "", "", ""],
      ["Summary", "Imported this month", s.importedMonth, "", "", "", "", ""],
      ["Summary", "Calls this month", s.callsMonth, "", "", "", "", ""],
      ["Summary", "Converted", s.converted, "", "", "", "", ""],
      ...s.statuses.map((x) => ["Status", x.name, x.count, pctText(x.count, s.leads), "", "", "", ""]),
      ...s.sources.map(([k, v]) => ["Lead source", k, v, pctText(v, s.leads), "", "", "", ""]),
      ...s.branches.map((b) => ["Branch", b.name, b.leads, b.callers, b.calls, b.converted, b.head, ""]),
      ...s.callers.map((x) => ["Caller", x.name, x.assigned, x.calls, x.interested, x.converted, x.branch, x.tl]),
    ];
    downloadXlsx(`${c.id}-summary.xlsx`, "Summary", ["Type", "Name", "Leads / count", "Share / callers / calls", "Calls / interested", "Converted", "Branch / head", "Team leader"], rows);
  };

  return (
    <Page title={c.name} crumb="LeadPilot / Super Admin / Clients" actions={<>
      <Link href="/super/clients" className="btn sm"><ArrowLeftIcon size={14} /> All clients</Link>
      <LoginAsButton client={c} small={false} />
      <button className="btn sm" onClick={exportAll}><DownloadIcon size={14} /> Export Excel</button>
      <Link href={`/super/clients/new?edit=${c.id}`} className="btn primary sm"><PencilIcon size={14} /> Edit client</Link>
    </>}>
      <div className="cs-meta">
        <Badge tone={c.status === "Active" ? "green" : c.status.startsWith("Trial") ? "blue" : c.status === "Suspended" ? "gray" : "red"}>{c.status}</Badge>
        <span>{c.plan} plan</span><span>·</span><span>{c.industry}{c.city && ` · ${c.city}`}</span><span>·</span>
        <span>Admin: <b>{c.admin.name || "—"}</b>{c.admin.email && ` (${c.admin.email})`}</span><span>·</span>
        <span>Health <Badge tone={healthTone(c.health)}>{c.health}</Badge></span><span>·</span><span>Last active {c.active}</span>
      </div>

      <div className="cs-tiles">
        <Tile label="Total leads" value={fmt(s.leads)} sub={`${fmt(s.importedToday)} added today`} tone="blue" />
        <Tile label="Imported this month" value={fmt(s.importedMonth)} sub={pctText(s.importedMonth, s.leads) + " of all leads"} />
        <Tile label="Callers" value={fmt(s.callers.length)} sub={`${s.tls} team leaders · ${s.admins} admin`} />
        <Tile label="Branches" value={fmt(s.branches.length)} sub={`Limit ${c.limits.branches}`} />
        <Tile label="Calls this month" value={fmt(s.callsMonth)} sub={s.callers.length ? `${fmt(Math.round(s.callsMonth / s.callers.length))} per caller` : "—"} />
        <Tile label="Converted" value={fmt(s.converted)} sub={pctText(s.converted, s.leads) + " of leads"} tone="green" />
        <Tile label="Overdue follow-ups" value={fmt(s.overdue)} sub={`${fmt(s.followToday)} due today`} tone={s.overdue ? "red" : undefined} />
        <Tile label="Seats used" value={`${usedSeats} / ${seats}`} sub={`${c.access.length}/${ACCESS_ITEMS.length} features on`} />
      </div>

      <div className="cs-two">
        <Card title="Leads by status" sub={`${fmt(s.leads)} leads`}><StatusBreakdown rows={s.statuses} total={s.leads} /></Card>
        <Card title="Where leads came from" sub="How the leads got into the CRM">
          <NumBars rows={s.sources} />
          <div className="cs-mini">
            <div><span>Imported today</span><b>{fmt(s.importedToday)}</b></div>
            <div><span>This month</span><b>{fmt(s.importedMonth)}</b></div>
            <div><span>Interested</span><b>{fmt(s.statuses.find((x) => x.id === "interested")?.count ?? 0)}</b></div>
          </div>
        </Card>
      </div>

      <Card title={`Branches (${s.branches.length})`} flush>
        {s.branches.length === 0 ? <div className="muted small" style={{ padding: 16 }}>No users yet.</div> : (
          <div className="cs-scroll">
            <table className="tbl">
              <thead><tr><th>Branch</th><th>Head</th><th className="num">Team leaders</th><th className="num">Callers</th><th className="num">Leads</th><th className="num">Calls (month)</th><th className="num">Converted</th><th className="num">Conv. %</th><th className="num">Overdue</th></tr></thead>
              <tbody>{s.branches.map((b) => (
                <tr key={b.name}><td><b>{b.name}</b></td><td>{b.head}</td><td className="num">{b.tls}</td><td className="num">{b.callers}</td><td className="num">{fmt(b.leads)}</td><td className="num">{fmt(b.calls)}</td><td className="num">{fmt(b.converted)}</td><td className="num">{pctText(b.converted, b.leads)}</td><td className="num">{b.overdue ? <span style={{ color: "var(--red)" }}>{b.overdue}</span> : 0}</td></tr>
              ))}</tbody>
              <tfoot><tr><td><b>Total</b></td><td /><td className="num"><b>{s.branches.reduce((a, b) => a + b.tls, 0)}</b></td><td className="num"><b>{s.callers.length}</b></td><td className="num"><b>{fmt(s.leads)}</b></td><td className="num"><b>{fmt(s.branches.reduce((a, b) => a + b.calls, 0))}</b></td><td className="num"><b>{fmt(s.branches.reduce((a, b) => a + b.converted, 0))}</b></td><td /><td className="num"><b>{s.overdue}</b></td></tr></tfoot>
            </table>
          </div>
        )}
      </Card>

      <SessionLog clientId={c.id} />

      <Card title={`Callers (${s.callers.length})`} sub="Sorted by calls this month" flush right={
        <div className="row nowrap" style={{ gap: 8 }}>
          {s.branches.length > 1 && <Select label="Branch" value={branch} onChange={setBranch} options={["All", ...s.branches.map((b) => b.name)]} />}
          <SearchBox value={q} onChange={setQ} placeholder="Search caller" width={200} />
        </div>
      }>
        {s.callers.length === 0 ? <div className="muted small" style={{ padding: 16 }}>No callers added yet.</div> : (
          <div className="cs-scroll cs-callers">
            <table className="tbl">
              <thead><tr><th>#</th><th>Caller</th><th>Branch</th><th>Team leader</th><th className="num">Leads</th><th className="num">Calls (month)</th><th className="num">Interested</th><th className="num">Converted</th><th className="num">Pending</th><th className="num">Overdue</th><th>Last active</th></tr></thead>
              <tbody>{callers.map((x, i) => (
                <tr key={x.name}><td className="muted">{i + 1}</td><td><b>{x.name}</b></td><td className="small">{x.branch}</td><td className="small">{x.tl}</td><td className="num">{fmt(x.assigned)}</td><td className="num">{fmt(x.calls)}</td><td className="num">{fmt(x.interested)}</td><td className="num">{fmt(x.converted)}</td><td className="num">{fmt(x.pending)}</td><td className="num">{x.overdue ? <span style={{ color: "var(--red)" }}>{x.overdue}</span> : 0}</td><td className="small muted">{x.active}</td></tr>
              ))}
              {callers.length === 0 && <tr><td colSpan={11} className="muted small" style={{ textAlign: "center", padding: 18 }}>No caller matches.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  );
}
