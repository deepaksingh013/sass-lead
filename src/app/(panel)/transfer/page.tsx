"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, FilterXIcon, InboxIcon, UserXIcon, UsersIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Avatar } from "@/components/ui";
import { useSelection, useToast } from "@/components/interactive";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";
import { Pagination } from "@/components/pagination";
import { Truncate } from "@/components/truncate";
import { StatusPill } from "@/components/status-fields";
import { useLeadView } from "@/components/lead-view";
import { ALL_LEADS, PICK_USERS, SAMPLE_LEADS, type Lead } from "@/lib/data";
import { useImportedLeads } from "@/lib/imported-leads";
import { addedOf } from "@/lib/lead-meta";
import { setFollowUp, useFollowUps } from "@/lib/follow-ups";
import { useStatusConfig } from "@/lib/status-config";
import { useTeam } from "@/lib/team";

const EVERYONE = "__all", NOBODY = "__nobody";
/** The client's own statuses in four plain groups, by the type each status has in Setup → Call Statuses */
type Group = "pending" | "follow" | "won" | "lost";
const GROUPS: { id: Group; label: string; type: string; color: string }[] = [
  { id: "pending", label: "Pending", type: "Open", color: "#b45309" },
  { id: "follow", label: "In follow-up", type: "Follow-up", color: "#2563eb" },
  { id: "won", label: "Completed", type: "Closed – won", color: "#15803d" },
  { id: "lost", label: "Rejected", type: "Closed – lost", color: "#dc2626" },
];
type Counts = Record<Group | "total" | "overdue", number>;
type SortBy = keyof Counts;
/** what is open in the leads table */
type Look = { owner: string; group: Group | "all"; overdue?: boolean };

const dayOf = (id: string) => { const m = /^(\d+) Dec/.exec(addedOf(id).at); return m ? Number(m[1]) : 20; };
const ADDED = [{ value: "any", label: "Any time" }, { value: "week", label: "Last 7 days" }, { value: "older7", label: "Older than 7 days" }, { value: "older14", label: "Older than 14 days" }];
const addedOk = (id: string, a: string) => a === "any" || (a === "week" ? dayOf(id) >= 14 : a === "older7" ? dayOf(id) < 14 : dayOf(id) < 7);
const FOLLOW = [{ value: "any", label: "Any" }, { value: "overdue", label: "Overdue" }, { value: "has", label: "Has a follow-up" }, { value: "none", label: "No follow-up" }];
const n = (x: number) => x.toLocaleString("en-IN");

export default function LeadTransfer() {
  const { statuses } = useStatusConfig();
  const imported = useImportedLeads();
  const [changes, setChanges] = useState<Record<string, Partial<Lead>>>({});
  const rows = useMemo(() => [...imported, ...ALL_LEADS, ...SAMPLE_LEADS].map((l) => ({ ...l, ...changes[l.id] })), [imported, changes]);
  const groupOf = useMemo(() => {
    const m = new Map(statuses.map((s) => [s.id, GROUPS.find((g) => g.type === s.type)?.id ?? "pending"]));
    return (l: Lead): Group => m.get(l.status) ?? "pending";
  }, [statuses]);
  const [look, setLook] = useState<Look | null>(null);

  return (
    <Page title="Lead Transfer" crumb="Acme Realty / Leads / Transfer">
      {look
        ? <Leads key={`${look.owner}${look.group}${look.overdue}`} look={look} setLook={setLook} rows={rows} groupOf={groupOf} changes={changes} setChanges={setChanges} />
        : null}
      {/* stays mounted, so its search, sort and page are still there after going back */}
      <People hidden={!!look} rows={rows} groupOf={groupOf} onOpen={setLook} />
    </Page>
  );
}

/* ==================== 1 · who has how many leads, and in what state ==================== */
function People({ hidden, rows, groupOf, onOpen }: { hidden: boolean; rows: Lead[]; groupOf: (l: Lead) => Group; onOpen: (l: Look) => void }) {
  const { statuses } = useStatusConfig();
  const { roles, members } = useTeam();
  const NEXT = useFollowUps();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("any");
  const [team, setTeam] = useState("any");
  const [branch, setBranch] = useState("any");
  const [sort, setSort] = useState<SortBy | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(0), [q, role, team, branch, sort]);

  const counts = useMemo(() => {
    const zero = (): Counts => ({ total: 0, overdue: 0, pending: 0, follow: 0, won: 0, lost: 0 });
    const m = new Map<string, Counts>([[EVERYONE, zero()]]);
    for (const l of rows) {
      const who = l.owner ?? NOBODY, g = groupOf(l);
      if (!m.has(who)) m.set(who, zero());
      for (const c of [m.get(who)!, m.get(EVERYONE)!]) { c.total++; c[g]++; if (NEXT[l.id]?.overdue && (g === "pending" || g === "follow")) c.overdue++; }
    }
    return { of: (who: string) => m.get(who) ?? zero(), owners: [...m.keys()].filter((k) => k !== EVERYONE && k !== NOBODY) };
  }, [rows, groupOf, NEXT]);

  const meta = (name: string) => members.find((m) => m.name === name);
  const uniq = (l: (string | undefined)[]) => [...new Set(l.filter((x): x is string => !!x && x !== "—"))];
  const filtered = !!q || role !== "any" || team !== "any" || branch !== "any";
  const clear = () => { setQ(""); setRole("any"); setTeam("any"); setBranch("any"); };
  const list = uniq([...PICK_USERS.map((p) => p.name), ...counts.owners]).filter((p) => {
    const m = meta(p);
    return p.toLowerCase().includes(q.trim().toLowerCase()) && (role === "any" || m?.roleId === role) && (team === "any" || m?.team === team) && (branch === "any" || m?.branch === branch);
  });
  if (sort) list.sort((a, b) => counts.of(b)[sort] - counts.of(a)[sort]);
  // leads nobody has, and everyone together, stay on top
  const fixed = filtered ? [] : [EVERYONE, NOBODY];
  const shown = list.slice(page * pageSize, (page + 1) * pageSize);

  const head = (id: SortBy, label: string, hint?: string) => (
    <th className="tf-num" aria-sort={sort === id ? "descending" : undefined} title={hint}>
      <button type="button" className={`tf-sort ${sort === id ? "on" : ""}`} onClick={() => setSort(sort === id ? null : id)}>{label}<ArrowDownIcon size={12} /></button>
    </th>
  );
  const row = (who: string, i: number | null) => {
    const c = counts.of(who), m = meta(who);
    const name = who === EVERYONE ? "Everyone" : who === NOBODY ? "Unassigned" : who;
    const leave = PICK_USERS.find((x) => x.name === who)?.leave;
    const roleName = roles.find((r) => r.id === m?.roleId)?.name;
    const cell = (k: Group | "overdue", color: string, label: string) => (
      <td className="tf-num">{c[k]
        ? <button type="button" className="tf-n" style={{ ["--c" as string]: color }} aria-label={`${name}: ${c[k]} ${label}`} onClick={() => onOpen(k === "overdue" ? { owner: who, group: "all", overdue: true } : { owner: who, group: k })}>{n(c[k])}</button>
        : <span className="faint">0</span>}</td>
    );
    return (
      <tr key={who} className={i === null ? "tf-fixed" : ""} style={{ cursor: c.total ? "pointer" : undefined }} onClick={(e) => { if (c.total && !(e.target as HTMLElement).closest("button")) onOpen({ owner: who, group: "all" }); }}>
        <td className="lv-sn">{i ?? ""}</td>
        <td><div className="row nowrap" style={{ gap: 9 }}>
          {who === EVERYONE ? <span className="tf-ic"><UsersIcon size={14} /></span> : who === NOBODY ? <span className="tf-ic amber"><UserXIcon size={14} /></span> : <Avatar name={who} size="sm" />}
          <span><b>{name}</b>{leave && <span className="badge t-amber" style={{ marginLeft: 6 }}>On leave</span>}<div className="xs muted">{who === EVERYONE ? "All leads together" : who === NOBODY ? "Leads nobody has" : [roleName, m?.team !== "—" && m?.team].filter(Boolean).join(" · ") || "No role yet"}</div></span>
        </div></td>
        <td className="tf-num b">{n(c.total)}</td>
        {GROUPS.map((g) => <Cell key={g.id}>{cell(g.id, g.color, g.label)}</Cell>)}
        {cell("overdue", "#dc2626", "overdue")}
        <td style={{ textAlign: "right" }}><button type="button" className="btn sm" disabled={!c.total} onClick={() => onOpen({ owner: who, group: "all" })}>View leads <ArrowRightIcon size={13} /></button></td>
      </tr>
    );
  };

  if (hidden) return null;
  return (
    <>
      <div className="card lv-toolbar">
        <div className="lv-filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search people by name" />
          <Select label="Role" value={role} onChange={setRole} options={[{ value: "any", label: "Any" }, ...roles.map((r) => ({ value: r.id, label: r.name, dot: r.color }))]} />
          <Select label="Team" value={team} onChange={setTeam} options={[{ value: "any", label: "Any" }, ...uniq(members.map((m) => m.team))]} />
          <Select label="Branch" value={branch} onChange={setBranch} options={[{ value: "any", label: "Any" }, ...uniq(members.map((m) => m.branch))]} />
          {filtered && <button type="button" className="fon-clear" onClick={clear}><FilterXIcon size={14} /> Clear filters</button>}
          <span className="small muted ml-auto">Click a number to see those leads and move them</span>
        </div>
      </div>
      <div className="card flush list-fill">
        <div className="tbl-wrap tbl-scroll">
          <table className="tbl">
            <thead><tr>
              <th className="lv-sn">#</th><th>Person</th>{head("total", "Total leads")}
              {GROUPS.map((g) => <Cell key={g.id}>{head(g.id, g.label, statuses.filter((s) => s.type === g.type).map((s) => s.name).join(", "))}</Cell>)}
              {head("overdue", "Overdue", "Follow-up date has passed")}<th />
            </tr></thead>
            <tbody>
              {fixed.map((w) => row(w, null))}
              {shown.map((p, i) => row(p, page * pageSize + i + 1))}
              {!list.length && <tr><td colSpan={9} className="small muted" style={{ textAlign: "center", padding: 32 }}>No people match. <button type="button" className="link" onClick={clear}>Clear filters</button></td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination sticky={false} page={page} pageSize={pageSize} total={list.length} onPage={setPage} onPageSize={setPageSize} />
      </div>
    </>
  );
}
/** only carries the key: the cell itself is made by a helper */
const Cell = ({ children }: { children: React.ReactNode }) => <>{children}</>;

/* ==================== 2 · their leads: tick, choose the new person, transfer ==================== */
function Leads({ look, setLook, rows, groupOf, changes, setChanges }: {
  look: Look; setLook: (l: Look | null) => void; rows: Lead[]; groupOf: (l: Lead) => Group;
  changes: Record<string, Partial<Lead>>; setChanges: (c: Record<string, Partial<Lead>>) => void;
}) {
  const toast = useToast();
  const sel = useSelection();
  const { view } = useLeadView();
  const { statuses } = useStatusConfig();
  const NEXT = useFollowUps();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("any");
  const [campaign, setCampaign] = useState("any");
  const [added, setAdded] = useState("any");
  const [follow, setFollow] = useState(look.overdue ? "overdue" : "any");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [to, setTo] = useState("");
  const [after, setAfter] = useState("keep");
  const [keepFollow, setKeepFollow] = useState(true);
  // a tick never stays on a lead that is out of sight
  const change = (set: (v: string) => void) => (v: string) => { set(v); setPage(0); sel.clear(); };

  const name = look.owner === EVERYONE ? "Everyone" : look.owner === NOBODY ? "Unassigned" : look.owner;
  const theirs = rows.filter((l) => look.owner === EVERYONE || (l.owner ?? NOBODY) === look.owner);
  const inGroup = look.group === "all" ? theirs : theirs.filter((l) => groupOf(l) === look.group);
  const find = q.toLowerCase().replace(/\s/g, "");
  const shown = inGroup.filter((l) => (status === "any" || l.status === status) && (campaign === "any" || l.campaign === campaign) && addedOk(l.id, added)
    && (follow === "any" || (follow === "overdue" ? !!NEXT[l.id]?.overdue && ["pending", "follow"].includes(groupOf(l)) : follow === "has" ? !!NEXT[l.id] : !NEXT[l.id]))
    && (l.name + l.mobile).toLowerCase().replace(/\s/g, "").includes(find));
  const paged = shown.slice(page * pageSize, (page + 1) * pageSize);
  const filtered = !!q || status !== "any" || campaign !== "any" || added !== "any" || follow !== "any";
  const clear = () => { setQ(""); setStatus("any"); setCampaign("any"); setAdded("any"); setFollow("any"); setPage(0); sel.clear(); };
  const picked = shown.filter((l) => sel.has(l.id));
  const pageTicked = paged.length > 0 && paged.every((l) => sel.has(l.id));
  const newName = statuses.find((s) => s.id === "new")?.name ?? "New";

  const transfer = () => {
    if (!picked.length || !to) return;
    const before = changes, next = { ...changes }, who = to === NOBODY ? "Unassigned" : to;
    for (const l of picked) next[l.id] = { ...next[l.id], owner: to === NOBODY ? null : to, role: to === NOBODY ? "" : "Telecaller", activity: "Just now", activitySub: `Transferred from ${l.owner ?? "Unassigned"}`, ...(after === "new" && { status: "new" }) };
    const dates = picked.filter((l) => !keepFollow && NEXT[l.id]).map((l) => [l.id, NEXT[l.id]] as const);
    if (dates.length) setFollowUp(dates.map(([id]) => id), null);
    setChanges(next); setPage(0); sel.clear();
    toast({
      title: `${n(picked.length)} lead${picked.length > 1 ? "s" : ""} moved to ${who}`,
      sub: [after === "new" ? `Status set to ${newName}` : "Status kept", keepFollow ? "follow-ups kept" : "follow-ups cleared"].join(" · "),
      actions: [{ label: "Undo", light: true, onClick: () => { dates.forEach(([id, d]) => setFollowUp(id, d)); setChanges(before); } }],
    });
  };

  return (
    <>
      <div className="card lv-toolbar">
        <div className="lv-filters">
          <button type="button" className="btn sm" onClick={() => setLook(null)}><ArrowLeftIcon size={14} /> All people</button>
          <b style={{ fontSize: 15 }}>{name}</b>
          <SearchBox value={q} onChange={change(setQ)} placeholder="Lead name or phone" />
          <Select label="Status" value={status} onChange={change(setStatus)} options={[{ value: "any", label: "Any" }, ...statuses.filter((s) => inGroup.some((l) => l.status === s.id)).map((s) => ({ value: s.id, label: s.name, dot: s.color, sub: String(inGroup.filter((l) => l.status === s.id).length) }))]} />
          <Select label="Campaign" value={campaign} onChange={change(setCampaign)} options={[{ value: "any", label: "All" }, ...new Set(inGroup.map((l) => l.campaign))]} />
          <Select label="Added" value={added} onChange={change(setAdded)} options={ADDED} />
          <Select label="Follow-up" value={follow} onChange={change(setFollow)} options={FOLLOW} />
          {filtered && <button type="button" className="fon-clear" onClick={clear}><FilterXIcon size={14} /> Clear filters</button>}
        </div>
      </div>

      <div className="card flush list-fill">
        <div className="tf-tabs" role="tablist">
          {[{ id: "all" as const, label: "All", color: "#1d4ed8" }, ...GROUPS].map((g) => (
            <button key={g.id} type="button" role="tab" aria-selected={look.group === g.id} className={`lv-tab ${look.group === g.id ? "on" : ""}`} style={{ ["--c" as string]: g.color }} onClick={() => setLook({ owner: look.owner, group: g.id })}>
              {g.id !== "all" && <span className="lv-tab-dot" />}{g.label}<span className="lv-tab-n">{n(g.id === "all" ? theirs.length : theirs.filter((l) => groupOf(l) === g.id).length)}</span>
            </button>
          ))}
        </div>
        <div className={`tf-bar ${picked.length ? "on" : ""}`}>
          {!picked.length ? <span className="small muted">Tick the leads you want to move, then choose who gets them</span> : (<>
            <b className="small">{n(picked.length)} selected</b>
            {picked.length < shown.length && <button type="button" className="link small" onClick={() => sel.setAll(shown.map((l) => l.id), true)}>Select all {n(shown.length)}</button>}
            <button type="button" className="link small" onClick={() => sel.clear()}>Unselect</button>
            <span className="tf-do">
              <label className="row nowrap small" style={{ gap: 6 }}><input type="checkbox" className="cb" checked={keepFollow} onChange={() => setKeepFollow(!keepFollow)} /> Keep follow-up dates</label>
              <Select label="Status" value={after} onChange={setAfter} options={[{ value: "keep", label: "Keep same" }, { value: "new", label: `Set to ${newName}`, sub: "start again" }]} />
              <Select label="Give to" value={to} onChange={setTo} placeholder="Choose person" options={[
                ...PICK_USERS.filter((u) => u.name !== look.owner).map((u) => ({ value: u.name, label: u.name, sub: u.leave ? "On leave" : `${rows.filter((l) => l.owner === u.name).length} leads now`, disabled: u.leave })),
                ...(look.owner === NOBODY ? [] : [{ value: NOBODY, label: "Nobody (unassign)" }]),
              ]} />
              <button type="button" className="btn primary sm" disabled={!to} onClick={transfer}>Transfer {n(picked.length)} <ArrowRightIcon size={14} /></button>
            </span>
          </>)}
        </div>
        <div className="tbl-wrap tbl-scroll">
          {!shown.length ? (
            <div className="col" style={{ alignItems: "center", padding: "44px 20px", gap: 8 }}><InboxIcon size={30} color="#cbd5e1" /><b>No leads here</b>
              {filtered && <button type="button" className="btn sm" onClick={clear}><FilterXIcon size={14} /> Clear filters</button>}</div>
          ) : (
            <table className="tbl">
              <thead><tr>
                <th style={{ width: 36 }}><input type="checkbox" className="cb" aria-label="Select all on this page" checked={pageTicked} onChange={(e) => sel.setAll(paged.map((l) => l.id), e.target.checked)} /></th>
                <th className="lv-sn">#</th><th>Lead</th><th>Mobile</th><th>Status</th>{look.owner === EVERYONE && <th>Assigned to</th>}<th>Campaign</th><th>Added</th><th>Next follow-up</th>
              </tr></thead>
              <tbody>
                {paged.map((l, i) => (
                  <tr key={l.id} className={sel.has(l.id) ? "sel" : ""} style={{ cursor: "pointer" }} onClick={(e) => { if (!(e.target as HTMLElement).closest("button,input")) sel.toggle(l.id); }}>
                    <td><input type="checkbox" className="cb" aria-label={`Select ${l.name}`} checked={sel.has(l.id)} onChange={() => sel.toggle(l.id)} /></td>
                    <td className="lv-sn">{page * pageSize + i + 1}</td>
                    <td><button type="button" className="b lv-namebtn" onClick={() => view(l)}>{l.name}</button></td>
                    <td className="nowrap">+91 {l.mobile}</td>
                    <td><StatusPill id={l.status} /></td>
                    {look.owner === EVERYONE && <td className="nowrap">{l.owner ?? <span className="faint">Unassigned</span>}</td>}
                    <td><Truncate text={l.campaign} max={210} /></td>
                    <td className="nowrap">{addedOf(l.id).at}</td>
                    <td className={`nowrap ${NEXT[l.id]?.overdue ? "red" : ""}`}>{NEXT[l.id]?.when ?? <span className="faint">–</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <Pagination sticky={false} page={page} pageSize={pageSize} total={shown.length} onPage={(p) => { setPage(p); }} onPageSize={setPageSize} />
      </div>
    </>
  );
}
