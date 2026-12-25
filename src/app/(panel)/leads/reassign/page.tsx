"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRightIcon, FilterXIcon, HistoryIcon, InboxIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { useSelection, useToast } from "@/components/interactive";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";
import { Pagination } from "@/components/pagination";
import { StatusPill } from "@/components/status-fields";
import { useLeadView } from "@/components/lead-view";
import { Truncate } from "@/components/truncate";
import { ALL_LEADS, CAMPAIGNS, PICK_USERS, SAMPLE_LEADS, type Lead } from "@/lib/data";
import { remarkOf } from "@/lib/lead-meta";
import { useImportedLeads } from "@/lib/imported-leads";
import { useFollowUps } from "@/lib/follow-ups";
import { useStatusConfig } from "@/lib/status-config";

const NOBODY = "__nobody";
/** days since last activity ("Today, …", "Yesterday, …", "17 Dec, …"; demo today = 20 Dec) */
const idleDays = (a: string) => (/^(Today|Just now)/.test(a) ? 0 : a.startsWith("Yesterday") ? 1 : ((m) => (m ? 20 - Number(m[1]) : 30))(/^(\d+) Dec/.exec(a)));
const IDLE = [{ value: "any", label: "Any time" }, { value: "3", label: "No work for 3+ days" }, { value: "7", label: "No work for 7+ days" }, { value: "14", label: "No work for 14+ days" }];
export default function Reassign() {
  const toast = useToast();
  const sel = useSelection();
  const { view } = useLeadView();
  const { statuses } = useStatusConfig();
  const imported = useImportedLeads();
  const nextOf = useFollowUps();
  const [changes, setChanges] = useState<Record<string, Partial<Lead>>>({});
  const rows = useMemo(() => [...imported, ...ALL_LEADS, ...SAMPLE_LEADS].map((l) => ({ ...l, ...changes[l.id] })), [imported, changes]);

  // filters
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("any");
  const [owner, setOwner] = useState("any");
  const [campaign, setCampaign] = useState("any");
  const [idle, setIdle] = useState("any");
  const [follow, setFollow] = useState("any");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const owners = [...new Set(rows.map((r) => r.owner).filter(Boolean))] as string[];
  const shown = rows.filter((r) => (status === "any" || r.status === status)
    && (owner === "any" || (owner === NOBODY ? !r.owner : r.owner === owner))
    && (campaign === "any" || r.campaign.includes(campaign))
    && (idle === "any" || idleDays(r.activity) >= Number(idle))
    && (follow === "any" || (follow === "overdue" ? !!nextOf[r.id]?.overdue : !nextOf[r.id]))
    && (r.name + r.mobile + (r.owner ?? "") + r.campaign).toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, "")));
  const filtered = !!q || status !== "any" || owner !== "any" || campaign !== "any" || idle !== "any" || follow !== "any";
  const clear = () => { setQ(""); setStatus("any"); setOwner("any"); setCampaign("any"); setIdle("any"); setFollow("any"); };
  // a tick never stays on a lead that is out of sight
  useEffect(() => { setPage(0); sel.clear(); }, [q, status, owner, campaign, idle, follow]); // eslint-disable-line react-hooks/exhaustive-deps
  const paged = shown.slice(page * pageSize, (page + 1) * pageSize);
  const [hPage, setHPage] = useState(0);
  const [hSize, setHSize] = useState(25);
  const [tab, setTab] = useState<"leads" | "recent">("leads");

  // who gets them, and their status after that: "keep", "reopen" (only closed leads become New) or a status id
  const [to, setTo] = useState("");
  const [after, setAfter] = useState("keep");
  const [history, setHistory] = useState<{ when: string; n: number; from: string; to: string; status: string }[]>([
    { when: "18 Dec, 5:40 PM", n: 12, from: "Rohit Nair", to: "Karan Mehta", status: "Status kept" },
  ]);
  const picked = shown.filter((r) => sel.has(r.id));
  const closed = (id: string) => !!statuses.find((s) => s.id === id)?.type.startsWith("Closed");
  const nameOf = (id: string) => statuses.find((s) => s.id === id)?.name ?? "New";

  const submit = () => {
    if (!picked.length || !to) return;
    const before = changes, next = { ...changes }, toName = to === NOBODY ? "Unassigned" : to;
    for (const p of picked) {
      next[p.id] = { ...next[p.id], owner: to === NOBODY ? null : to, role: to === NOBODY ? "" : "Telecaller", activity: "Just now", activitySub: `Re-assigned from ${p.owner ?? "Unassigned"}`,
        ...(after === "keep" || (after === "reopen" && !closed(p.status)) ? {} : { status: after === "reopen" ? "new" : after }) };
    }
    setChanges(next);
    const froms = [...new Set(picked.map((p) => p.owner ?? "Unassigned"))];
    const statusText = after === "keep" ? "Status kept" : after === "reopen" ? `Closed leads set to ${nameOf("new")}` : `Status set to ${nameOf(after)}`;
    setHistory([{ when: "Just now", n: picked.length, from: froms.length > 1 ? `${froms.length} people` : froms[0], to: toName, status: statusText }, ...history]);
    toast({ title: `${picked.length} lead${picked.length > 1 ? "s" : ""} re-assigned to ${toName}`, sub: statusText, actions: [{ label: "Undo", light: true, onClick: () => { setChanges(before); setHistory((h) => h.slice(1)); } }] });
    setPage(0); sel.clear();
  };

  return (
    <Page title="Re-assign Leads" crumb="Acme Realty / Leads / Re-assign">
          <div className="card lv-toolbar">
            <div className="lv-filters">
              <SearchBox value={q} onChange={setQ} placeholder="Lead, phone, owner or campaign" />
              <Select label="Status" value={status} onChange={setStatus} options={[{ value: "any", label: "Any (incl. closed)" }, ...statuses.map((s) => ({ value: s.id, label: s.name, dot: s.color }))]} />
              <Select label="Owner" value={owner} onChange={setOwner} options={[{ value: "any", label: "Anyone" }, { value: NOBODY, label: "Unassigned" }, ...owners.map((o) => ({ value: o, label: o }))]} />
              <Select label="Campaign" value={campaign} onChange={setCampaign} options={[{ value: "any", label: "All" }, ...CAMPAIGNS.map((c) => ({ value: c.name, label: c.name }))]} />
              <Select label="Last worked" value={idle} onChange={setIdle} options={IDLE} />
              <Select label="Follow-up" value={follow} onChange={setFollow} options={[{ value: "any", label: "Any" }, { value: "overdue", label: "Overdue" }, { value: "none", label: "No follow-up" }]} />
              {filtered && <button type="button" className="fon-clear" onClick={clear}><FilterXIcon size={14} /> Clear filters</button>}
            </div>
          </div>

      <div className="card flush list-fill">
        <div className="tf-tabs" role="tablist">
          {([["leads", "Leads", shown.length], ["recent", "Recent re-assigns", history.length]] as const).map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`lv-tab ${tab === id ? "on" : ""}`} style={{ ["--c" as string]: "#1d4ed8" }} onClick={() => setTab(id)}>
              {id === "recent" && <HistoryIcon size={14} />}{label}<span className="lv-tab-n">{n.toLocaleString("en-IN")}</span>
            </button>
          ))}
        </div>

        {tab === "leads" ? (<>
          <div className={`tf-bar ${picked.length ? "on" : ""}`}>
            {!picked.length ? <span className="small muted">Tick the leads you want to re-assign, then choose who gets them</span> : (<>
              <b className="small">{picked.length.toLocaleString("en-IN")} selected</b>
              {picked.length < shown.length && <button type="button" className="link small" onClick={() => sel.setAll(shown.map((r) => r.id), true)}>Select all {shown.length.toLocaleString("en-IN")}</button>}
              <button type="button" className="link small" onClick={() => sel.clear()}>Unselect</button>
              <span className="tf-do">
                <Select label="Status" value={after} onChange={setAfter} options={[{ value: "keep", label: "Keep same" }, { value: "reopen", label: `Closed leads to ${nameOf("new")}`, sub: "others stay same" }, ...statuses.filter((s) => s.active).map((s) => ({ value: s.id, label: `Set to ${s.name}`, dot: s.color }))]} />
                <Select label="Give to" value={to} onChange={setTo} placeholder="Choose person" options={[...PICK_USERS.map((u) => ({ value: u.name, label: u.name, sub: u.leave ? "On leave" : `${rows.filter((r) => r.owner === u.name).length} leads now`, disabled: u.leave })), { value: NOBODY, label: "Nobody (unassign)" }]} />
                <button type="button" className="btn primary sm" disabled={!to} onClick={submit}>Re-assign {picked.length.toLocaleString("en-IN")} <ArrowRightIcon size={14} /></button>
              </span>
            </>)}
          </div>
          <div className="tbl-wrap tbl-scroll">
            {shown.length === 0 ? (
              <div className="col" style={{ alignItems: "center", padding: "40px 20px", gap: 8 }}>
                <InboxIcon size={32} color="#cbd5e1" /><b>No leads match</b>
                {filtered && <button className="btn sm" onClick={clear}><FilterXIcon size={14} /> Clear filters</button>}
              </div>
            ) : (
                    <table className="tbl">
                      <thead><tr><th style={{ width: 36 }}><input type="checkbox" className="cb" aria-label="Select all on this page" checked={paged.length > 0 && paged.every((r) => sel.has(r.id))} onChange={(e) => sel.setAll(paged.map((r) => r.id), e.target.checked)} /></th><th className="lv-sn">#</th><th>Lead</th><th>Status now</th><th>Owner</th><th>Campaign</th><th>Last worked</th><th>Last note</th></tr></thead>
                      <tbody>
                        {paged.map((l, i) => {
                          const d = idleDays(l.activity);
                          return (
                            <tr key={l.id} className={sel.has(l.id) ? "sel" : ""} onClick={(e) => { if (!(e.target as HTMLElement).closest("button,input")) sel.toggle(l.id); }} style={{ cursor: "pointer" }}>
                              <td><input type="checkbox" className="cb" aria-label={`Select ${l.name}`} checked={sel.has(l.id)} onChange={() => sel.toggle(l.id)} /></td>
                              <td className="lv-sn">{page * pageSize + i + 1}</td>
                              <td><button className="b lv-namebtn" onClick={() => view(l)}>{l.name}</button><div className="xs muted">+91 {l.mobile}</div></td>
                              <td><StatusPill id={l.status} /></td>
                              <td className="small nowrap-text">{l.owner ?? <span className="faint">Unassigned</span>}</td>
                              <td className="small"><Truncate text={l.campaign} max={170} /></td>
                              <td className={`small nowrap-text ${d >= 7 ? "red b" : ""}`}>{d === 0 ? "Today" : d === 1 ? "Yesterday" : `${d} days ago`}</td>
                              <td className="small"><Truncate text={remarkOf(l)} max={200} /></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
            )}
          </div>
          <Pagination sticky={false} page={page} pageSize={pageSize} total={shown.length} onPage={setPage} onPageSize={setPageSize} />
        </>) : (<>
          <div className="tbl-wrap tbl-scroll">
            <table className="tbl">
              <thead><tr><th className="lv-sn">#</th><th>When</th><th>Leads</th><th>From</th><th>To</th><th>Status</th></tr></thead>
              <tbody>{history.slice(hPage * hSize, (hPage + 1) * hSize).map((h, i) => (
                <tr key={i}><td className="lv-sn">{hPage * hSize + i + 1}</td><td className="nowrap">{h.when}</td><td><b>{h.n}</b></td><td>{h.from}</td><td><b>{h.to}</b></td><td>{h.status}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <Pagination sticky={false} page={hPage} pageSize={hSize} total={history.length} onPage={setHPage} onPageSize={setHSize} />
        </>)}
      </div>
    </Page>
  );
}
