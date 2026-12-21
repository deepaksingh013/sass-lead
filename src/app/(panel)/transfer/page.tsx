"use client";

import { useMemo, useState } from "react";
import { ArrowRightIcon, CheckIcon, UserXIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Avatar, Note } from "@/components/ui";
import { Toggle, useToast } from "@/components/interactive";
import { SearchBox } from "@/components/search";
import { StatusPill } from "@/components/status-fields";
import { ALL_LEADS, PICK_USERS, SAMPLE_LEADS, type Lead } from "@/lib/data";
import { NEXT, addedOf } from "@/lib/lead-meta";
import { useStatusConfig } from "@/lib/status-config";

const UNASSIGNED = "Unassigned";
type Added = "any" | "week" | "older7" | "older30";
const ADDED: { id: Added; label: string }[] = [
  { id: "any", label: "Any time" }, { id: "week", label: "Last 7 days" }, { id: "older7", label: "Older than 7 days" }, { id: "older30", label: "Older than 14 days" },
];
type Follow = "any" | "overdue" | "none" | "has";
const FOLLOW: { id: Follow; label: string }[] = [
  { id: "any", label: "Any" }, { id: "overdue", label: "Overdue only" }, { id: "has", label: "Has a follow-up" }, { id: "none", label: "No follow-up" },
];
const dayOf = (id: string) => { const m = /^(\d+) Dec/.exec(addedOf(id).at); return m ? Number(m[1]) : 20; };
const addedOk = (id: string, a: Added) => a === "any" || (a === "week" ? dayOf(id) >= 14 : a === "older7" ? dayOf(id) < 14 : dayOf(id) < 7);
const followOk = (id: string, f: Follow) => f === "any" || (f === "overdue" ? !!NEXT[id]?.overdue : f === "has" ? !!NEXT[id] : !NEXT[id]);

export default function LeadTransfer() {
  const toast = useToast();
  const { statuses } = useStatusConfig();
  const [rows, setRows] = useState<Lead[]>(() => [...ALL_LEADS, ...SAMPLE_LEADS]);
  const [from, setFrom] = useState<string | null>(null);
  const [camps, setCamps] = useState<string[]>([]); // empty = all
  const [sts, setSts] = useState<string[]>([]); // empty = all
  const [added, setAdded] = useState<Added>("any");
  const [follow, setFollow] = useState<Follow>("any");
  const [oneByOne, setOneByOne] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [to, setTo] = useState<string | null>(null);
  const [resetStatus, setResetStatus] = useState(false);
  const [keepFollow, setKeepFollow] = useState(true);
  const [notify, setNotify] = useState(true);

  const people = [...PICK_USERS.map((p) => p.name), UNASSIGNED];
  const ownerOf = (l: Lead) => l.owner ?? UNASSIGNED;
  const countOf = (name: string) => rows.filter((l) => ownerOf(l) === name).length;
  const theirs = useMemo(() => rows.filter((l) => ownerOf(l) === from), [rows, from]);
  const campList = [...new Set(theirs.map((l) => l.campaign))];
  const stList = statuses.filter((s) => theirs.some((l) => l.status === s.id));

  // leads that match step 2
  const matching = theirs.filter((l) => (!camps.length || camps.includes(l.campaign)) && (!sts.length || sts.includes(l.status)) && addedOk(l.id, added) && followOk(l.id, follow));
  const chosen = oneByOne ? matching.filter((l) => picked.includes(l.id)) : matching;
  const ready = !!from && chosen.length > 0 && !!to;
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const pickFrom = (name: string) => { setFrom(name); setCamps([]); setSts([]); setAdded("any"); setFollow("any"); setPicked([]); setOneByOne(false); setTo((t) => (t === name ? null : t)); };

  const transfer = () => {
    if (!ready) return;
    const before = rows; const ids = chosen.map((l) => l.id); const n = ids.length;
    setRows(rows.map((l) => (ids.includes(l.id) ? { ...l, owner: to === UNASSIGNED ? null : to, status: resetStatus ? "new" : l.status, activity: "Just now", activitySub: `Transferred from ${from}` } : l)));
    toast({
      title: `${n} lead${n > 1 ? "s" : ""} moved from ${from} to ${to}`,
      sub: [resetStatus ? "Status reset to New" : "Status kept", keepFollow ? "follow-ups kept" : "follow-ups cleared", notify && to !== UNASSIGNED ? `${to!.split(" ")[0]} notified` : ""].filter(Boolean).join(" · "),
      actions: [{ label: "Undo", light: true, onClick: () => setRows(before) }],
    });
    setFrom(null); setTo(null); setPicked([]); setOneByOne(false);
  };

  const step = (n: number, title: string, done: boolean, active: boolean, extra?: React.ReactNode) => (
    <div className="row" style={{ gap: 10, marginBottom: 12 }}>
      <span className={`tr-step ${done ? "done" : active ? "on" : ""}`}>{done ? <CheckIcon size={14} /> : n}</span>
      <b style={{ fontSize: 15 }}>{title}</b>
      {extra}
    </div>
  );
  const off = (on: boolean) => ({ opacity: on ? 1 : 0.5, pointerEvents: on ? ("auto" as const) : ("none" as const) });

  return (
    <Page title="Lead Transfer" crumb="Acme Realty / Leads / Transfer">
      <div className="muted small" style={{ marginTop: -6 }}>Move leads from one person to another. Choose exactly which leads: by campaign, status or date, or tick them one by one.</div>

      {/* 1. From */}
      <div className="card">
        {step(1, "Whose leads?", !!from, !from)}
        <div className="tr-people">
          {people.map((p) => {
            const u = PICK_USERS.find((x) => x.name === p);
            return (
              <button key={p} className={`tr-person ${from === p ? "on" : ""}`} onClick={() => pickFrom(p)}>
                {p === UNASSIGNED ? <span className="tr-unassigned"><UserXIcon size={15} /></span> : <Avatar name={p} size="sm" />}
                <span style={{ minWidth: 0 }}><b className="small">{p}</b><span className="xs muted" style={{ display: "block" }}>{countOf(p)} leads{u?.leave ? " · on leave" : ""}</span></span>
                {from === p && <CheckIcon size={15} className="ml-auto" color="var(--primary)" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Which leads */}
      <div className="card" style={off(!!from)}>
        {step(2, "Which leads?", !!from && chosen.length > 0, !!from, from && <span className="tr-count">{chosen.length} of {theirs.length} leads</span>)}
        {!from ? <div className="small muted">Pick a person first.</div> : (
          <div className="col" style={{ gap: 14 }}>
            <div className="tr-filter">
              <span className="tr-flabel">Campaign</span>
              <div className="row" style={{ gap: 6 }}>
                <button className={`chip ${!camps.length ? "on" : ""}`} onClick={() => setCamps([])}>All campaigns</button>
                {campList.map((c) => <button key={c} className={`chip ${camps.includes(c) ? "on" : ""}`} onClick={() => setCamps(toggle(camps, c))}>{c} · {theirs.filter((l) => l.campaign === c).length}</button>)}
              </div>
            </div>
            <div className="tr-filter">
              <span className="tr-flabel">Status</span>
              <div className="row" style={{ gap: 6 }}>
                <button className={`chip ${!sts.length ? "on" : ""}`} onClick={() => setSts([])}>All statuses</button>
                {stList.map((s) => <button key={s.id} className={`chip ${sts.includes(s.id) ? "on" : ""}`} onClick={() => setSts(toggle(sts, s.id))}><span className="dot" style={{ background: s.color }} /> {s.name} · {theirs.filter((l) => l.status === s.id).length}</button>)}
              </div>
            </div>
            <div className="tr-filter">
              <span className="tr-flabel">Added</span>
              <div className="row" style={{ gap: 6 }}>{ADDED.map((a) => <button key={a.id} className={`chip ${added === a.id ? "on" : ""}`} onClick={() => setAdded(a.id)}>{a.label}</button>)}</div>
            </div>
            <div className="tr-filter">
              <span className="tr-flabel">Follow-up</span>
              <div className="row" style={{ gap: 6 }}>{FOLLOW.map((a) => <button key={a.id} className={`chip ${follow === a.id ? "on" : ""}`} onClick={() => setFollow(a.id)}>{a.label}</button>)}</div>
            </div>
            <div className="tr-filter">
              <span className="tr-flabel">Pick one by one</span>
              <div className="row" style={{ gap: 10 }}>
                <Toggle on={oneByOne} onChange={(v) => { setOneByOne(v); setPicked(v ? matching.map((l) => l.id) : []); }} />
                <span className="small muted">{oneByOne ? `${chosen.length} ticked. Untick the ones to keep with ${from}.` : `All ${matching.length} matching leads will move.`}</span>
              </div>
            </div>
            {oneByOne && (
              <div className="tr-list">
                <div className="row" style={{ gap: 8, padding: 8, borderBottom: "1px solid var(--line)" }}>
                  <input type="checkbox" className="cb" aria-label="Tick all" checked={matching.length > 0 && matching.every((l) => picked.includes(l.id))} onChange={(e) => setPicked(e.target.checked ? matching.map((l) => l.id) : [])} />
                  <SearchBox value={q} onChange={setQ} placeholder="Find a lead" />
                </div>
                <div style={{ maxHeight: 260, overflowY: "auto" }}>
                  {matching.filter((l) => (l.name + l.mobile).toLowerCase().includes(q.toLowerCase())).map((l) => (
                    <label key={l.id} className="tr-lead">
                      <input type="checkbox" className="cb" checked={picked.includes(l.id)} onChange={() => setPicked(toggle(picked, l.id))} />
                      <b className="small" style={{ minWidth: 150 }}>{l.name}</b>
                      <span className="xs muted" style={{ minWidth: 110 }}>+91 {l.mobile}</span>
                      <StatusPill id={l.status} />
                      <span className="xs muted ml-auto">{l.campaign}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. To */}
      <div className="card" style={off(!!from)}>
        {step(3, "Give them to", !!to, !!from && !to)}
        <div className="tr-people">
          {people.filter((p) => p !== from).map((p) => {
            const u = PICK_USERS.find((x) => x.name === p);
            return (
              <button key={p} className={`tr-person ${to === p ? "on" : ""}`} disabled={u?.leave} onClick={() => setTo(to === p ? null : p)}>
                {p === UNASSIGNED ? <span className="tr-unassigned"><UserXIcon size={15} /></span> : <Avatar name={p} size="sm" />}
                <span style={{ minWidth: 0 }}><b className="small">{p === UNASSIGNED ? "Nobody (unassign)" : p}</b><span className="xs muted" style={{ display: "block" }}>{u?.leave ? "On leave" : `${countOf(p)} leads now`}</span></span>
                {to === p && <CheckIcon size={15} className="ml-auto" color="var(--primary)" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Options */}
      <div className="card" style={off(!!from)}>
        {step(4, "After moving", false, false)}
        <div className="col" style={{ gap: 10 }}>
          <label className="row" style={{ gap: 10 }}><Toggle on={resetStatus} onChange={setResetStatus} /><span className="small">Start again from <b>New</b> <span className="muted">(otherwise the status stays the same)</span></span></label>
          <label className="row" style={{ gap: 10 }}><Toggle on={keepFollow} onChange={setKeepFollow} /><span className="small">Keep their follow-up dates</span></label>
          <label className="row" style={{ gap: 10 }}><Toggle on={notify} onChange={setNotify} /><span className="small">Tell the new person (notification)</span></label>
        </div>
      </div>

      {/* Summary */}
      <div className={`card row tr-summary ${ready ? "ready" : ""}`}>
        <div style={{ flex: 1, fontSize: 15 }}>
          {ready ? <>Move <b>{chosen.length} lead{chosen.length > 1 ? "s" : ""}</b> from <b>{from}</b> to <b>{to}</b></> : <span className="muted">{!from ? "1 · Pick whose leads to move" : !chosen.length ? "2 · No leads match. Change the filters." : "3 · Pick who gets them"}</span>}
        </div>
        <button className="btn primary" style={{ padding: "9px 20px" }} disabled={!ready} onClick={transfer}>Transfer leads <ArrowRightIcon size={15} /></button>
      </div>

      <Note tone="green">Nothing is lost. Calls, recordings, notes and WhatsApp chats move with each lead. You can <b>Undo</b> right after.</Note>
    </Page>
  );
}
