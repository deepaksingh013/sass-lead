"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Page } from "@/components/shell";
import { Badge } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { healthTone } from "@/lib/data";
import { ACCESS_ITEMS, updateClient, useClients, type Client } from "@/lib/clients";
import { ChevronRightIcon, DownloadIcon, PlusIcon } from "lucide-react";
import { totalStats } from "@/lib/client-stats";
import { NumBars, StatusBreakdown, Tile, pctText } from "@/components/client-stats";
import { fmt } from "@/lib/data";
import { downloadXlsx } from "@/lib/xlsx";
import { LoginAsButton } from "@/components/support-session";
import { SearchBox } from "@/components/search";

export function ClientsView({ startOpen }: { startOpen: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const rows = useClients();
  const [q, setQ] = useState("");
  const t = useMemo(() => totalStats(rows), [rows]);
  const statOf = (id: string) => t.rows.find((x) => x.c.id === id)!.s;
  const exportAll = () => downloadXlsx("all-clients.xlsx", "Clients",
    ["Client", "Industry", "Plan", "Status", "Total leads", "Imported this month", "Admins", "Team leaders", "Callers", "Branches", "Calls (month)", "Converted", "Overdue", ...t.statuses.map((x) => x.name)],
    t.rows.map(({ c, s }) => [c.name, c.industry, c.plan, c.status, s.leads, s.importedMonth, s.admins, s.tls, s.callers.length, s.branches.length, s.callsMonth, s.converted, s.overdue, ...t.statuses.map((x) => s.statuses.find((y) => y.id === x.id)?.count ?? 0)]));
  // old link /super/clients?new=1 → the Add client page
  useEffect(() => { if (startOpen) router.replace("/super/clients/new"); }, [startOpen, router]);
  const setStatus = (c: Client, status: string) => { updateClient(c.id, { status }); toast({ title: `${c.name} → ${status}` }); };
  return (
    <Page title="Clients / Tenants" crumb="LeadPilot / Super Admin / Clients" actions={<><button className="btn sm" onClick={exportAll}><DownloadIcon size={14} /> Export Excel</button><Link className="btn primary sm" href="/super/clients/new"><PlusIcon size={14} /> Add client</Link></>}>
      {/* ── all clients added up ── */}
      <div className="cs-tiles">
        <Tile label="Clients" value={fmt(t.clients)} sub={`${t.active} active · ${t.trial} on trial`} tone="blue" />
        <Tile label="Total leads" value={fmt(t.leads)} sub={`${fmt(t.importedToday)} added today`} />
        <Tile label="Imported this month" value={fmt(t.importedMonth)} sub={pctText(t.importedMonth, t.leads) + " of all leads"} />
        <Tile label="Callers" value={fmt(t.callers)} sub={`${fmt(t.tls)} team leaders · ${t.admins} admins`} />
        <Tile label="Branches" value={fmt(t.branches)} sub={`${(t.branches / Math.max(1, t.clients)).toFixed(1)} per client`} />
        <Tile label="Calls this month" value={fmt(t.callsMonth)} />
        <Tile label="Converted" value={fmt(t.converted)} sub={pctText(t.converted, t.leads) + " of leads"} tone="green" />
        <Tile label="Overdue follow-ups" value={fmt(t.overdue)} tone={t.overdue ? "red" : undefined} />
      </div>
      <div className="cs-two">
        <div className="card cs-card"><div className="cs-ch"><b>All leads by status</b><span className="xs muted">{fmt(t.leads)} leads · all clients</span></div><StatusBreakdown rows={t.statuses} total={t.leads} /></div>
        <div className="card cs-card"><div className="cs-ch"><b>Where leads came from</b><span className="xs muted">all clients</span></div><NumBars rows={t.sources} />
          <div className="cs-ch" style={{ marginTop: 16 }}><b>Leads per client</b></div>
          <NumBars rows={[...t.rows].sort((a, b) => b.s.leads - a.s.leads).map(({ c, s }) => [c.name, s.leads] as [string, number])} color="#8b5cf6" />
        </div>
      </div>
      <div className="row"><SearchBox value={q} onChange={setQ} placeholder="Search clients" width={320} /><span className="muted small ml-auto">{rows.length} clients</span></div>
      <div className="card flush">
        <table className="tbl">
          <thead><tr><th>Client</th><th>Plan</th><th>Access</th><th>Users</th><th className="num">Leads</th><th className="num">This month</th><th className="num">Callers</th><th className="num">Branches</th><th className="num">Calls (month)</th><th>Health</th><th>Last active</th><th>Status</th><th /></tr></thead>
          <tbody>{rows.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).map((c) => (
            <tr key={c.id}>
              <td><Link href={`/super/clients/${c.id}`} className="cs-cname"><b>{c.name}</b><ChevronRightIcon size={13} /></Link><div className="xs muted">{c.industry}{c.city && ` · ${c.city}`}</div></td><td>{c.plan}</td>
              <td className="small">{c.access.length}/{ACCESS_ITEMS.length}</td>
              <td className="nowrap">{c.users}</td><td className="num">{fmt(statOf(c.id).leads)}</td><td className="num">{fmt(statOf(c.id).importedMonth)}</td><td className="num">{statOf(c.id).callers.length}</td><td className="num">{statOf(c.id).branches.length}</td><td className="num">{fmt(statOf(c.id).callsMonth)}</td><td><Badge tone={healthTone(c.health)}>{c.health}</Badge></td><td>{c.active}</td>
              <td><Badge tone={c.status === "Active" ? "green" : c.status.startsWith("Trial") ? "blue" : c.status === "Suspended" ? "gray" : "red"}>{c.status}</Badge></td>
              <td><div className="row nowrap">
                <Link className="btn xs primary" href={`/super/clients/${c.id}`}>Details</Link>
                <Link className="btn xs" href={`/super/clients/new?edit=${c.id}`}>Edit</Link>
                <LoginAsButton client={c} />
                {c.status === "Suspended" ? <button className="btn xs" onClick={() => setStatus(c, "Active")}>Reactivate</button> : <button className="btn xs" style={{ color: "var(--red)" }} onClick={() => setStatus(c, "Suspended")}>Suspend</button>}
              </div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </Page>
  );
}
