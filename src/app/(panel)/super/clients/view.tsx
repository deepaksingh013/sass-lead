"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Page } from "@/components/shell";
import { Badge } from "@/components/ui";
import { Modal, useToast } from "@/components/interactive";
import { healthTone } from "@/lib/data";
import { PLANS, isPanelOff, setPanel, useClients, type Client } from "@/lib/clients";
import { Switch } from "@/components/access-editor";
import { Select } from "@/components/select";
import { ChevronRightIcon, DownloadIcon, FilterXIcon, PlusIcon } from "lucide-react";
import { totalStats } from "@/lib/client-stats";
import { fmt } from "@/lib/data";
import { downloadXlsx } from "@/lib/xlsx";
import { LoginAsButton } from "@/components/support-session";
import { SearchBox } from "@/components/search";
import { Pagination } from "@/components/pagination";
/** "Trial · 5d" → "Trial" */
const kindOf = (status: string) => status.split(" · ")[0];

export function ClientsView({ startOpen }: { startOpen: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const rows = useClients();
  const [q, setQ] = useState("");
  const t = useMemo(() => totalStats(rows), [rows]);
  const statOf = (id: string) => t.rows.find((x) => x.c.id === id)!.s;
  const [panel, setPanelF] = useState("any");
  const [status, setStatus] = useState("any");
  const [plan, setPlan] = useState("any");
  const [asked, setAsk] = useState<Client | null>(null);
  const filtered = !!q || panel !== "any" || status !== "any" || plan !== "any";
  const clear = () => { setQ(""); setPanelF("any"); setStatus("any"); setPlan("any"); };
  const shown = rows.filter((c) => `${c.name} ${c.city}`.toLowerCase().includes(q.trim().toLowerCase()) && (panel === "any" || (panel === "off") === isPanelOff(c)) && (status === "any" || kindOf(c.status) === status) && (plan === "any" || c.plan === plan));
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(0), [q, panel, status, plan]);
  const paged = shown.slice(page * pageSize, (page + 1) * pageSize);
  const exportAll = () => downloadXlsx("all-clients.xlsx", "Clients",
    ["Client", "Industry", "Plan", "Status", "Total leads", "Imported this month", "Admins", "Team leaders", "Callers", "Branches", "Calls (month)", "Converted", "Overdue", ...t.statuses.map((x) => x.name)],
    t.rows.map(({ c, s }) => [c.name, c.industry, c.plan, c.status, s.leads, s.importedMonth, s.admins, s.tls, s.callers.length, s.branches.length, s.callsMonth, s.converted, s.overdue, ...t.statuses.map((x) => s.statuses.find((y) => y.id === x.id)?.count ?? 0)]));
  // old link /super/clients?new=1 → the Add client page
  useEffect(() => { if (startOpen) router.replace("/super/clients/new"); }, [startOpen, router]);
  const off = isPanelOff(asked ?? undefined);
  const confirm = () => {
    if (!asked) return;
    setPanel(asked, off); setAsk(null);
    toast({ title: `${asked.name}: panel is ${off ? "on" : "off"}`, sub: off ? "Their team can use it again" : "Their team can't use it now" });
  };
  return (
    <Page title="Clients / Tenants" crumb="LeadPilot / Super Admin / Clients" count={rows.length} actions={<><button className="btn sm" onClick={exportAll}><DownloadIcon size={14} /> Export Excel</button><Link className="btn primary sm" href="/super/clients/new"><PlusIcon size={14} /> Add client</Link></>}>
      <div className="card lv-toolbar">
        <div className="lv-filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search client or city" />
          <Select label="Panel" value={panel} onChange={setPanelF} options={[{ value: "any", label: "Any" }, { value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          <Select label="Status" value={status} onChange={setStatus} options={[{ value: "any", label: "Any" }, ...new Set(rows.map((c) => kindOf(c.status)))]} />
          <Select label="Plan" value={plan} onChange={setPlan} options={[{ value: "any", label: "Any" }, ...PLANS]} />
          {filtered && <button type="button" className="fon-clear" onClick={clear}><FilterXIcon size={14} /> Clear filters</button>}
        </div>
      </div>
      <div className="card flush list-fill">
        <div className="tbl-wrap tbl-scroll">
        <table className="tbl">
          <thead><tr><th className="lv-sn">#</th><th>Client</th><th>Panel</th><th>Status</th><th>Plan</th><th>Users</th><th className="num">Leads</th><th className="num">This month</th><th className="num">Branches</th><th className="num">Calls (month)</th><th>Health</th><th>Last active</th><th /></tr></thead>
          <tbody>{paged.map((c, i) => (
            <tr key={c.id}>
              <td className="lv-sn">{page * pageSize + i + 1}</td>
              <td><Link href={`/super/clients/${c.id}`} className="cs-cname"><b>{c.name}</b><ChevronRightIcon size={13} /></Link><div className="xs muted">{c.industry}{c.city && ` · ${c.city}`}</div></td>
              <td><label className="row nowrap cp-tog"><Switch on={!isPanelOff(c)} label={`${c.name} panel`} onChange={() => setAsk(c)} /><span className={isPanelOff(c) ? "red b" : "muted"}>{isPanelOff(c) ? "Off" : "On"}</span></label></td>
              <td className="nowrap"><Badge tone={c.status === "Active" ? "green" : c.status.startsWith("Trial") ? "blue" : c.status === "Suspended" ? "gray" : "red"}>{c.status}</Badge></td>
              <td>{c.plan}</td>
              <td className="nowrap">{c.users}</td><td className="num">{fmt(statOf(c.id).leads)}</td><td className="num">{fmt(statOf(c.id).importedMonth)}</td><td className="num">{statOf(c.id).branches.length}</td><td className="num">{fmt(statOf(c.id).callsMonth)}</td><td><Badge tone={healthTone(c.health)}>{c.health}</Badge></td><td className="nowrap">{c.active}</td>
              <td><div className="row nowrap">
                <Link className="btn xs primary" href={`/super/clients/${c.id}`}>Details</Link>
                <Link className="btn xs" href={`/super/clients/new?edit=${c.id}`}>Edit</Link>
                <LoginAsButton client={c} />
              </div></td>
            </tr>
          ))}
          {!shown.length && <tr><td colSpan={13} className="small muted" style={{ textAlign: "center", padding: 32 }}>No clients match. <button type="button" className="link" onClick={clear}>Clear filters</button></td></tr>}
          </tbody>
        </table>
        </div>
        {shown.length > 0 && <Pagination sticky={false} page={page} pageSize={pageSize} total={shown.length} onPage={setPage} onPageSize={setPageSize} />}
      </div>
      <Modal open={!!asked} onClose={() => setAsk(null)} size="sm" title={off ? `Turn on ${asked?.name}?` : `Turn off ${asked?.name}?`}
        footer={<><button className="btn ml-auto" onClick={() => setAsk(null)}>Cancel</button><button className={`btn ${off ? "primary" : "danger"}`} onClick={confirm}>{off ? "Yes, turn on" : "Yes, turn off"}</button></>}>
        {asked && <ul className="cp-ask">{(off
          ? ["Their whole team can use the panel again.", "All their leads and data are as they left them.", `Status goes back to ${asked.statusBefore ?? "Active"}.`]
          : [<>All <b>{asked.users.split("/")[0].trim()} users</b> are locked out of the panel.</>, <>They see: <b>“Your panel is turned off. Contact LeadPilot.”</b></>, "Nothing is deleted. You can turn it on again anytime."]
        ).map((x, i) => <li key={i}>{x}</li>)}</ul>}
      </Modal>
    </Page>
  );
}
