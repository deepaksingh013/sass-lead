"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Page } from "@/components/shell";
import { RecButton, StatusBadge, StatusDot } from "@/components/ui";
import { useSelection, useToast } from "@/components/interactive";
import { RecordingsModal, TransferByStatusModal, UpdateLeadModal } from "@/components/lead-modals";
import { AssignLeadsModal } from "@/components/assign-leads-modal";
import { CAMPAIGN_LEADS, STATUSES, campaignById, type Lead } from "@/lib/data";
import { Pagination } from "@/components/pagination";
import { ArrowLeftRightIcon, ChevronDownIcon, DownloadIcon, SearchIcon, UploadIcon, UserIcon, UsersIcon } from "lucide-react";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";

type ModalKind = null | "recordings" | "update" | "assign" | "transfer";

export default function CampaignLeads({ campaignId, open, status }: { campaignId: string; open?: string; status?: string }) {
  const c = campaignById(campaignId);
  const toast = useToast();
  const geeta = CAMPAIGN_LEADS[8];
  const [rows, setRows] = useState<Lead[]>(CAMPAIGN_LEADS);
  const [pg, setPg] = useState(0);
  const [pgSize, setPgSize] = useState(25);
  const [tab, setTab] = useState<string>(status ?? (open ? "all" : "pending"));
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<ModalKind>((["recordings", "update", "assign", "transfer"].includes(open ?? "") ? open : null) as ModalKind);
  const [active, setActive] = useState<Lead>(geeta);
  const sel = useSelection(open === "assign" || !open ? ["c1", "c5", "c9"] : []);

  const visible = useMemo(() => rows.filter((r) => (tab === "all" || r.status === tab) && (r.name + r.mobile).toLowerCase().includes(q.toLowerCase())), [rows, tab, q]);
  const openFor = (kind: ModalKind, lead: Lead) => { setActive(lead); setModal(kind); };
  const total = Object.values(c.counts).reduce((a, b) => a + b, 0);

  return (
    <Page title={c.name} crumb={`Acme Realty / Campaigns / ${c.name}`}
      actions={<><button className="btn sm"><DownloadIcon size={14} /> Export <ChevronDownIcon size={14} /></button><Link href="/import" className="btn sm"><UploadIcon size={14} /> Import Leads</Link><Link href="/campaigns" className="btn sm">← Back</Link></>}>
      <div className="card">
        <div className="row">
          <SearchBox value={q} onChange={setQ} placeholder="Search name or mobile" width={280} />
          <input className="input" type="date" style={{ width: 160 }} aria-label="From" />
          <input className="input" type="date" style={{ width: 160 }} aria-label="To" />
          <Select options={["All Users", "Priya", "Karan", "Fatima"]} style={{ width: 160 }} />
          <button className="btn ml-auto" onClick={() => setModal("transfer")}><ArrowLeftRightIcon size={14} /> Transfer Leads</button>
          <button className="btn primary" onClick={() => setModal("assign")}><UsersIcon size={14} /> Assign</button>
        </div>
        <div className="row mt12 nowrap" style={{ alignItems: "flex-start" }}>
          <div className="status-tabs" style={{ flex: 1 }}>
            {STATUSES.filter((s) => s.column && s.active).map((s) => (
              <button key={s.id} className={`status-tab ${tab === s.id ? "on" : ""}`} onClick={() => setTab(s.id)}><StatusDot color={s.color} />{s.name} <b>{(c.counts[s.id] ?? 0).toLocaleString("en-IN")}</b></button>
            ))}
            <button className={`status-tab ${tab === "all" ? "on" : ""}`} onClick={() => setTab("all")}>All <b>{total.toLocaleString("en-IN")}</b></button>
          </div>
          <div className="xs muted" style={{ width: 150 }}>Tabs come from your call statuses — add a status and it appears here</div>
        </div>
      </div>

      {sel.size > 0 && (
        <div className="bulkbar">
          <b>{sel.size} leads selected</b><span style={{ opacity: 0.85 }}>— actions work on these leads</span>
          <span className="ml-auto" />
          <button className="btn sm" onClick={() => setModal("assign")}>Assign</button>
          <button className="btn sm" onClick={() => setModal("transfer")}>Transfer</button>
          <button className="btn sm" onClick={() => openFor("update", rows.find((r) => sel.has(r.id)) ?? geeta)}>Change status</button>
          <button className="btn sm" onClick={sel.clear}>Clear</button>
        </div>
      )}

      <div className="card flush tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th><input type="checkbox" className="cb" checked={visible.length > 0 && visible.every((r) => sel.has(r.id))} onChange={(e) => sel.setAll(visible.map((r) => r.id), e.target.checked)} /></th>
              <th>Name / Mobile</th><th>Assigned to</th><th>Status</th><th>Last activity</th><th>Recordings <span className="badge t-green">NEW</span></th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id} className={sel.has(r.id) ? "sel" : ""}>
                <td><input type="checkbox" className="cb" checked={sel.has(r.id)} onChange={() => sel.toggle(r.id)} /></td>
                <td><b>{r.name}</b><div className="sub">{r.mobile}</div></td>
                <td><UserIcon size={14} /> {r.owner}<div className="sub">{r.role}</div></td>
                <td><StatusBadge id={r.status} /></td>
                <td>{r.activity}{r.activitySub && <div className="sub">{r.activitySub}</div>}</td>
                <td><RecButton count={r.recordings} onClick={() => openFor("recordings", r)} /></td>
                <td><button className="btn primary sm" onClick={() => openFor("update", r)}>Update</button></td>
              </tr>
            ))}
            {!visible.length && <tr><td colSpan={7} className="muted" style={{ textAlign: "center", padding: 30 }}>No leads in this view of the sample data — try the Pending or All tab.</td></tr>}
          </tbody>
        </table>
        <Pagination page={pg} pageSize={pgSize} onPage={setPg} onPageSize={setPgSize}
          total={tab === "all" ? total : c.counts[tab] ?? 0} label="Campaign leads" />
      </div>
      <div className="xs muted">&quot;Columns ▾&quot; lets each company choose extra columns (PIN code, address, custom fields). Name column stays fixed when scrolling sideways on mobile.</div>

      {modal === "recordings" && <RecordingsModal lead={active} campaign={c.name} onClose={() => setModal(null)} onUpdate={() => setModal("update")} />}
      {modal === "update" && (
        <UpdateLeadModal lead={active} campaign={c.name} onClose={() => setModal(null)}
          onSave={(s) => { setRows(rows.map((r) => (r.id === active.id ? { ...r, status: s, activity: "Just now", activitySub: "Updated by you" } : r))); setModal(null); toast({ title: `${active.name} updated`, sub: `Status → ${STATUSES.find((x) => x.id === s)?.name}` }); }} />
      )}
      {modal === "assign" && <AssignLeadsModal selected={sel.size} onClose={() => setModal(null)} onDone={(a) => { setModal(null); sel.clear(); toast({ title: `${a.count.toLocaleString("en-IN")} leads assigned to ${a.user}`, sub: "Status kept · owner notified", actions: [{ label: "Undo", light: true }] }); }} />}
      {modal === "transfer" && <TransferByStatusModal onClose={() => setModal(null)} onDone={(m) => { setModal(null); toast({ title: m, sub: "history & recordings kept", actions: [{ label: "Undo", light: true }] }); }} />}
    </Page>
  );
}
