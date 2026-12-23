"use client";

import { uiZoom } from "@/lib/ui-zoom";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRightIcon, CheckIcon, FilterXIcon, HistoryIcon, InboxIcon, RefreshCwIcon, UserXIcon, XIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Card } from "@/components/ui";
import { Toggle, useSelection, useToast } from "@/components/interactive";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";
import { StatusPill } from "@/components/status-fields";
import { useLeadView } from "@/components/lead-view";
import { Truncate } from "@/components/truncate";
import { ALL_LEADS, CAMPAIGNS, PICK_USERS, SAMPLE_LEADS, type Lead } from "@/lib/data";
import { NEXT, remarkOf } from "@/lib/lead-meta";
import { useImportedLeads } from "@/lib/imported-leads";
import { useStatusConfig } from "@/lib/status-config";

const NOBODY = "__nobody";
/** days since last activity ("Today, …", "Yesterday, …", "17 Dec, …"; demo today = 20 Dec) */
const idleDays = (a: string) => (/^(Today|Just now)/.test(a) ? 0 : a.startsWith("Yesterday") ? 1 : ((m) => (m ? 20 - Number(m[1]) : 30))(/^(\d+) Dec/.exec(a)));
const IDLE = [{ value: "any", label: "Any time" }, { value: "3", label: "No work for 3+ days" }, { value: "7", label: "No work for 7+ days" }, { value: "14", label: "No work for 14+ days" }];
const REASONS = ["Second try with senior agent", "Owner on leave", "Owner left the company", "Too many leads with owner", "Customer asked for someone else"];
type Mode = "keep" | "reopen" | "one";

export default function Reassign() {
  const toast = useToast();
  const sel = useSelection();
  const { view } = useLeadView();
  const { statuses } = useStatusConfig();
  const imported = useImportedLeads();
  // the options panel always fits the screen, so its Re-assign button is never below the fold
  const panel = useRef<HTMLElement>(null);
  const [panelH, setPanelH] = useState<number>();
  useEffect(() => {
    const fit = () => { const el = panel.current; if (el && innerWidth > 1150) setPanelH(Math.max(360, (innerHeight - el.getBoundingClientRect().top - 12) / uiZoom())); else setPanelH(undefined); };
    fit(); addEventListener("scroll", fit, { passive: true }); addEventListener("resize", fit);
    return () => { removeEventListener("scroll", fit); removeEventListener("resize", fit); };
  }, []);
  const [changes, setChanges] = useState<Record<string, Partial<Lead>>>({});
  const rows = useMemo(() => [...imported, ...ALL_LEADS, ...SAMPLE_LEADS].map((l) => ({ ...l, ...changes[l.id] })), [imported, changes]);

  // filters
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("any");
  const [owner, setOwner] = useState("any");
  const [campaign, setCampaign] = useState("any");
  const [idle, setIdle] = useState("any");
  const [follow, setFollow] = useState("any");
  const [limit, setLimit] = useState(50);
  const owners = [...new Set(rows.map((r) => r.owner).filter(Boolean))] as string[];
  const shown = rows.filter((r) => (status === "any" || r.status === status)
    && (owner === "any" || (owner === NOBODY ? !r.owner : r.owner === owner))
    && (campaign === "any" || r.campaign.includes(campaign))
    && (idle === "any" || idleDays(r.activity) >= Number(idle))
    && (follow === "any" || (follow === "overdue" ? !!NEXT[r.id]?.overdue : !NEXT[r.id]))
    && (r.name + r.mobile + (r.owner ?? "") + r.campaign).toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, "")));
  const filtered = !!q || status !== "any" || owner !== "any" || campaign !== "any" || idle !== "any" || follow !== "any";
  const clear = () => { setQ(""); setStatus("any"); setOwner("any"); setCampaign("any"); setIdle("any"); setFollow("any"); };

  // re-assign options
  const [to, setTo] = useState("");
  const [mode, setMode] = useState<Mode>("keep");
  const [oneStatus, setOneStatus] = useState("new");
  const [keepHistory, setKeepHistory] = useState(true);
  const [summary, setSummary] = useState(true);
  const [notify, setNotify] = useState(true);
  const [reason, setReason] = useState(REASONS[0]);
  const [history, setHistory] = useState<{ when: string; n: number; from: string; to: string; status: string; reason: string }[]>([
    { when: "18 Dec, 5:40 PM", n: 12, from: "Rohit Nair", to: "Karan Mehta", status: "Status kept", reason: "Owner on leave" },
  ]);
  const picked = rows.filter((r) => sel.has(r.id));
  const closed = (id: string) => statuses.find((s) => s.id === id)?.type.startsWith("Closed");
  const toName = to === NOBODY ? "Nobody (unassigned)" : to;
  const statusText = mode === "keep" ? "status kept" : mode === "reopen" ? `closed leads re-opened as ${statuses.find((s) => s.id === "new")?.name ?? "New"}` : `all set to ${statuses.find((s) => s.id === oneStatus)?.name}`;
  const ready = picked.length > 0 && !!to;
  const sameOwner = !!to && to !== NOBODY && picked.length > 0 && picked.every((p) => p.owner === to);

  const submit = () => {
    if (!ready) return;
    const before = changes;
    const next = { ...changes };
    for (const p of picked) {
      next[p.id] = { ...next[p.id], owner: to === NOBODY ? null : to, role: to === NOBODY ? "" : "Telecaller", activity: "Just now", activitySub: `Re-assigned: ${reason}`,
        ...(mode === "one" ? { status: oneStatus } : mode === "reopen" && closed(p.status) ? { status: "new" } : {}) };
    }
    setChanges(next);
    const froms = [...new Set(picked.map((p) => p.owner ?? "Unassigned"))];
    setHistory([{ when: "Just now", n: picked.length, from: froms.length > 1 ? `${froms.length} people` : froms[0], to: toName, status: statusText, reason }, ...history]);
    toast({ title: `${picked.length} lead${picked.length > 1 ? "s" : ""} re-assigned to ${toName}`, sub: `${statusText[0].toUpperCase()}${statusText.slice(1)} · ${keepHistory ? "history & recordings kept" : "fresh start"}`, actions: [{ label: "Undo", light: true, onClick: () => { setChanges(before); setHistory((h) => h.slice(1)); } }] });
    sel.clear();
  };

  return (
    <Page title="Re-assign Leads" crumb="Acme Realty / Leads / Re-assign">
      <div className="ra-layout">
        {/* ---------- left: find & tick leads ---------- */}
        <div className="col" style={{ gap: 12 }}>
          <div className="card lv-toolbar">
            <div className="lv-filters">
              <SearchBox value={q} onChange={setQ} placeholder="Lead, phone, owner or campaign" />
              <Select label="Status" value={status} onChange={setStatus} options={[{ value: "any", label: "Any (incl. closed)" }, ...statuses.map((s) => ({ value: s.id, label: s.name, dot: s.color }))]} />
              <Select label="Owner" value={owner} onChange={setOwner} options={[{ value: "any", label: "Anyone" }, { value: NOBODY, label: "Unassigned" }, ...owners.map((o) => ({ value: o, label: o }))]} />
              <Select label="Campaign" value={campaign} onChange={setCampaign} options={[{ value: "any", label: "All" }, ...CAMPAIGNS.map((c) => ({ value: c.name, label: c.name }))]} />
              <Select label="Last worked" value={idle} onChange={setIdle} options={IDLE} />
              <Select label="Follow-up" value={follow} onChange={setFollow} options={[{ value: "any", label: "Any" }, { value: "overdue", label: "Overdue" }, { value: "none", label: "No follow-up" }]} />
              {filtered && <button className="lv-clear" title="Clear filters" aria-label="Clear filters" onClick={clear}><FilterXIcon size={15} /></button>}
            </div>
          </div>

          {/* selection bar: the main button is right here too */}
          <div className={`ra-selbar ${sel.size ? "on" : ""}`}>
            <input type="checkbox" className="cb" aria-label="Tick all shown" checked={shown.length > 0 && shown.slice(0, limit).every((r) => sel.has(r.id))} onChange={(e) => sel.setAll(shown.slice(0, limit).map((r) => r.id), e.target.checked)} />
            {sel.size ? <b className="small">{sel.size} selected</b> : <span className="small muted">Tick the leads to re-assign · {shown.length.toLocaleString("en-IN")} found</span>}
            {sel.size > 0 && shown.length > limit && <button className="link small" onClick={() => sel.setAll(shown.map((r) => r.id), true)}>Tick all {shown.length}</button>}
            {sel.size > 0 && <button className="link small" onClick={() => sel.clear()}>Clear</button>}
            <button className="btn primary sm ml-auto" disabled={!ready} onClick={submit} title={!to ? "Choose who gets them on the right" : undefined}>
              <RefreshCwIcon size={14} /> Re-assign {sel.size || ""} {to ? `to ${to === NOBODY ? "nobody" : to.split(" ")[0]}` : ""}
            </button>
          </div>

          <div className="card flush">
            {shown.length === 0 ? (
              <div className="col" style={{ alignItems: "center", padding: "40px 20px", gap: 8 }}>
                <InboxIcon size={32} color="#cbd5e1" /><b>No leads match</b>
                {filtered && <button className="btn sm" onClick={clear}><FilterXIcon size={14} /> Clear filters</button>}
              </div>
            ) : (
              <div className="ra-scroll">
                <table className="tbl">
                  <thead><tr><th style={{ width: 36 }} /><th>Lead</th><th>Status now</th><th>Owner</th><th>Campaign</th><th>Last worked</th><th>Last note</th></tr></thead>
                  <tbody>
                    {shown.slice(0, limit).map((l) => {
                      const d = idleDays(l.activity);
                      return (
                        <tr key={l.id} className={sel.has(l.id) ? "sel" : ""} onClick={(e) => { if (!(e.target as HTMLElement).closest("button,input")) sel.toggle(l.id); }} style={{ cursor: "pointer" }}>
                          <td><input type="checkbox" className="cb" aria-label={`Select ${l.name}`} checked={sel.has(l.id)} onChange={() => sel.toggle(l.id)} /></td>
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
                {shown.length > limit && <div className="row" style={{ justifyContent: "center", padding: 10 }}><button className="btn sm" onClick={() => setLimit(limit + 50)}>Show 50 more ({shown.length - limit} left)</button></div>}
              </div>
            )}
          </div>

          <Card title={<span className="row" style={{ gap: 6 }}><HistoryIcon size={15} /> Recent re-assigns</span>} flush>
            <table className="tbl">
              <thead><tr><th>When</th><th>Leads</th><th>From → To</th><th>Status</th><th>Reason</th></tr></thead>
              <tbody>{history.map((h, i) => <tr key={i}><td className="small nowrap-text">{h.when}</td><td className="b">{h.n}</td><td className="small">{h.from} → <b>{h.to}</b></td><td className="small">{h.status}</td><td className="small muted">{h.reason}</td></tr>)}</tbody>
            </table>
          </Card>
        </div>

        {/* ---------- right: options, the button is always visible ---------- */}
        <aside ref={panel} className={`card ra-panel ${ready ? "ready" : ""}`} style={panelH ? { maxHeight: panelH } : undefined}>
          <div className="ra-head">
            <RefreshCwIcon size={17} />
            <div style={{ flex: 1 }}><b>Re-assign {picked.length || ""} lead{picked.length === 1 ? "" : "s"}</b><div className="xs muted">{picked.length ? `${picked.filter((p) => closed(p.status)).length} closed · ${picked.filter((p) => !p.owner).length} unassigned` : "Tick leads on the left"}</div></div>
          </div>

          <div className="ra-body">
            <div className="ra-sec">
              <span className="ra-n">1</span><b className="small">Give them to</b>
              <Select value={to} onChange={setTo} options={[{ value: "", label: "Choose a person…" }, ...PICK_USERS.map((u) => ({ value: u.name, label: u.name, sub: u.leave ? "on leave" : `${u.pending} pending`, disabled: u.leave })), { value: NOBODY, label: "Nobody (unassigned pool)", sub: "anyone can pick" }]} />
              {sameOwner && <div className="xs" style={{ color: "var(--amber)" }}>These leads already belong to {to}.</div>}
            </div>

            <div className="ra-sec">
              <span className="ra-n">2</span><b className="small">Status after re-assign</b>
              {([["keep", "Keep the same status", "Call Back stays Call Back"], ["reopen", "Re-open closed leads as New", "Not Interested → New · open leads keep their status"], ["one", "Set all to one status", "Choose the status below"]] as const).map(([k, t, s]) => (
                <button key={k} className={`im-choice ra-choice ${mode === k ? "on" : ""}`} onClick={() => setMode(k)}><span className="im-radio" /><span><b className="small">{t}</b><span className="xs muted" style={{ display: "block" }}>{s}</span></span></button>
              ))}
              {mode === "one" && <Select value={oneStatus} onChange={setOneStatus} options={statuses.filter((s) => s.active).map((s) => ({ value: s.id, label: s.name, dot: s.color }))} />}
            </div>

            <div className="ra-sec">
              <span className="ra-n">3</span><b className="small">Reason</b>
              <div className="row" style={{ gap: 5 }}>{REASONS.map((r) => <button key={r} className={`chip ${reason === r ? "on" : ""}`} style={{ fontSize: 11.5 }} onClick={() => setReason(r)}>{r}</button>)}</div>
              <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Or type a reason" />
            </div>

            <div className="ra-sec">
              <b className="small">Options</b>
              <label className="ra-opt"><Toggle on={keepHistory} onChange={setKeepHistory} /> Keep follow-ups, notes &amp; recordings</label>
              <label className="ra-opt"><Toggle on={summary} onChange={setSummary} /> Give new owner the last call summary</label>
              <label className="ra-opt"><Toggle on={notify} onChange={setNotify} /> Tell the old owner</label>
            </div>
          </div>

          {/* always visible */}
          <div className="ra-foot">
            <div className="small" style={{ marginBottom: 8 }}>
              {ready ? <><b>{picked.length}</b> lead{picked.length > 1 ? "s" : ""} <ArrowRightIcon size={12} /> <b>{toName}</b> · {statusText}</>
                : <span className="muted">{!picked.length ? "1 · Tick leads on the left" : "Choose who gets them (step 1)"}</span>}
            </div>
            <div className="row nowrap" style={{ gap: 8 }}>
              <button className="btn" disabled={!sel.size} onClick={() => sel.clear()}><XIcon size={14} /> Clear</button>
              <button className="btn primary" style={{ flex: 1, justifyContent: "center", padding: "10px" }} disabled={!ready} onClick={submit}>
                {to === NOBODY ? <UserXIcon size={15} /> : <CheckIcon size={15} />} Re-assign {picked.length || ""} lead{picked.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </Page>
  );
}
