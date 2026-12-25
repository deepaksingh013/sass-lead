"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlarmClockIcon, BellRingIcon, CalendarCheckIcon, CheckIcon, ChevronDownIcon, FilterXIcon, UsersIcon, XIcon } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons";
import { Page, useUser } from "@/components/shell";
import { Menu, useSelection, useToast } from "@/components/interactive";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";
import { StatusPill } from "@/components/status-fields";
import { UpdateLeadModal } from "@/components/update-lead-modal";
import { useLeadView } from "@/components/lead-view";
import { Truncate } from "@/components/truncate";
import { Pagination } from "@/components/pagination";
import { ALL_LEADS, CAMPAIGNS, PICK_USERS, SAMPLE_LEADS, type Lead } from "@/lib/data";
import { useImportedLeads } from "@/lib/imported-leads";
import { followUps, setFollowUp, useFollowUps } from "@/lib/follow-ups";
import { followUpAt, lateText, remarkOf, type FollowUp } from "@/lib/lead-meta";
import { useStatusConfig } from "@/lib/status-config";

type Age = "any" | "lt1" | "1to3" | "3to7" | "7plus";
const AGES: { id: Exclude<Age, "any">; label: string; color: string; test: (h: number) => boolean }[] = [
  { id: "lt1", label: "Under 1 day", color: "#f59e0b", test: (h) => h < 24 },
  { id: "1to3", label: "1–3 days", color: "#f97316", test: (h) => h >= 24 && h < 72 },
  { id: "3to7", label: "3–7 days", color: "#ef4444", test: (h) => h >= 72 && h < 168 },
  { id: "7plus", label: "7+ days", color: "#b91c1c", test: (h) => h >= 168 },
];
type Sort = "late" | "recent" | "name";

export default function Overdue() {
  const user = useUser();
  const isAgent = user?.role === "agent";
  const toast = useToast();
  const sel = useSelection();
  const { statuses } = useStatusConfig();
  const { view } = useLeadView();
  const [owners, setOwners] = useState<Record<string, string | null>>({});
  const imported = useImportedLeads();
  const next = useFollowUps();
  const [q, setQ] = useState("");
  const [owner, setOwner] = useState("Anyone");
  const [status, setStatus] = useState("any");
  const [campaign, setCampaign] = useState("All");
  const [age, setAge] = useState<Age>("any");
  const [hot, setHot] = useState(false);
  const [sort, setSort] = useState<Sort>("late");
  const [to, setTo] = useState("");
  const [updating, setUpdating] = useState<Lead | null>(null);

  // every overdue follow-up (agents: only their own)
  const all = useMemo(() => [...imported, ...ALL_LEADS, ...SAMPLE_LEADS]
    .map((l) => ({ ...l, owner: l.id in owners ? owners[l.id] : l.owner }))
    .filter((l) => next[l.id]?.overdue && (!isAgent || l.owner === user?.name))
    .map((l) => ({ lead: l, f: next[l.id] })), [imported, owners, next, isAgent, user?.name]); // eslint-disable-line react-hooks/exhaustive-deps
  const ownerList = [...new Set(all.map((x) => x.lead.owner).filter(Boolean))] as string[];
  const ageCount = (id: Age) => all.filter((x) => AGES.find((a) => a.id === id)!.test(x.f.lateHrs ?? 0)).length;

  const rows = all
    .filter(({ lead: l, f }) => (owner === "Anyone" || (owner === "Unassigned" ? !l.owner : l.owner === owner))
      && (status === "any" || l.status === status)
      && (campaign === "All" || l.campaign.includes(campaign))
      && (age === "any" || AGES.find((a) => a.id === age)!.test(f.lateHrs ?? 0))
      && (!hot || l.status === "interested")
      && (l.name + l.mobile).toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, "")))
    .sort((a, b) => (sort === "name" ? a.lead.name.localeCompare(b.lead.name) : sort === "late" ? a.f.ts - b.f.ts : b.f.ts - a.f.ts));
  const filtered = !!q || owner !== "Anyone" || status !== "any" || campaign !== "All" || age !== "any" || hot;
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => { setPage(0); }, [q, owner, status, campaign, age, hot, sort]);
  const paged = rows.slice(page * pageSize, (page + 1) * pageSize);
  const clear = () => { setQ(""); setOwner("Anyone"); setStatus("any"); setCampaign("All"); setAge("any"); setHot(false); };
  const byOwner = Object.entries(all.reduce<Record<string, number>>((m, x) => { const k = x.lead.owner ?? "Unassigned"; m[k] = (m[k] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);

  const move = (ids: string[], f: FollowUp, label: string) => {
    setFollowUp(ids, f);
    sel.clear(); toast({ title: `${ids.length} follow-up${ids.length > 1 ? "s" : ""} moved to ${f.when}`, sub: label });
  };

  return (
    <Page title="Overdue Follow-ups" count={all.length} crumb="Acme Realty / Leads / Overdue"
      actions={<Link href="/follow-ups" className="btn sm"><CalendarCheckIcon size={14} /> All follow-ups</Link>}>

      {/* late-by tiles: click to filter */}
      <div className="ov-tiles">
        <button className={`ov-tile ${age === "any" && !hot ? "on" : ""}`} style={{ ["--c" as string]: "#dc2626" }} onClick={() => { setAge("any"); setHot(false); }}>
          <AlarmClockIcon size={18} /><span><b>{all.length}</b> All overdue</span>
        </button>
        {AGES.map((a) => (
          <button key={a.id} className={`ov-tile ${age === a.id ? "on" : ""}`} style={{ ["--c" as string]: a.color }} onClick={() => setAge(age === a.id ? "any" : a.id)}>
            <span className="ov-dot" /><span><b>{ageCount(a.id)}</b> {a.label} late</span>
          </button>
        ))}
        <button className={`ov-tile ${hot ? "on" : ""}`} style={{ ["--c" as string]: "#16a34a" }} onClick={() => setHot(!hot)}>
          <span className="ov-dot" /><span><b>{all.filter((x) => x.lead.status === "interested").length}</b> Interested (hot)</span>
        </button>
      </div>

      {/* filters */}
      <div className="card lv-toolbar">
        <div className="lv-filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search name or phone" />
          {!isAgent && <Select label="Assigned" value={owner} onChange={setOwner} options={["Anyone", "Unassigned", ...ownerList]} />}
          <Select label="Status" value={status} onChange={setStatus} options={[{ value: "any", label: "Any" }, ...statuses.filter((s) => s.active).map((s) => ({ value: s.id, label: s.name, dot: s.color }))]} />
          <Select label="Campaign" value={campaign} onChange={setCampaign} options={["All", ...CAMPAIGNS.map((c) => c.name)]} />
          <Select label="Late by" value={age} onChange={(v) => setAge(v as Age)} options={[{ value: "any", label: "Any" }, ...AGES.map((a) => ({ value: a.id, label: a.label }))]} />
          {filtered && <button className="lv-clear" title="Clear filters" aria-label="Clear filters" onClick={clear}><FilterXIcon size={15} /></button>}
          <span className="lv-tools"><span className="lv-sortwrap"><Select label="Sort" value={sort} onChange={(v) => setSort(v as Sort)} options={[{ value: "late", label: "Most late first" }, { value: "recent", label: "Least late first" }, { value: "name", label: "Name A–Z" }]} /></span></span>
        </div>
        {!isAgent && byOwner.length > 0 && (
          <div className="ov-owners">
            <span className="xs muted">Who has the most:</span>
            {byOwner.slice(0, 6).map(([n, c]) => (
              <button key={n} className={`chip ${owner === n ? "on" : ""}`} onClick={() => setOwner(owner === n ? "Anyone" : n)}>{n} <b style={{ color: "var(--red)" }}>{c}</b></button>
            ))}
          </div>
        )}
      </div>

      {/* bulk */}
      {!isAgent && sel.size > 0 && (
        <div className="lv-bulk" role="toolbar" aria-label="Selected follow-ups">
          <span className="lv-bulk-count"><CheckIcon size={14} /> {sel.size} selected</span>
          <span className="lv-bulk-sep" />
          <span style={{ width: 190 }}><Select value={to} onChange={setTo} options={[{ value: "", label: "Give to…" }, ...PICK_USERS.filter((u) => !u.leave).map((u) => u.name)]} /></span>
          <button className="lv-bulk-btn" disabled={!to} onClick={() => { const ids = [...sel.sel]; setOwners({ ...owners, ...Object.fromEntries(ids.map((id) => [id, to])) }); sel.clear(); toast({ title: `${ids.length} overdue leads given to ${to}`, sub: "Follow-up date kept · they are notified" }); }}><UsersIcon size={15} /> Re-assign</button>
          <button className="lv-bulk-btn" onClick={() => move([...sel.sel], followUpAt(21, 11), "Moved to tomorrow 11 AM")}><CalendarCheckIcon size={15} /> Tomorrow</button>
          <button className="lv-bulk-btn" onClick={() => { toast({ title: `Reminder sent for ${sel.size} leads`, sub: "Owners get a notification" }); sel.clear(); }}><BellRingIcon size={15} /> Remind</button>
          <span className="lv-bulk-sep" />
          <button className="lv-bulk-x" aria-label="Clear selection" onClick={() => sel.clear()}><XIcon size={16} /></button>
        </div>
      )}

      <div className="card flush list-fill">
        {rows.length === 0 ? (
          <div className="col" style={{ alignItems: "center", padding: "46px 20px", gap: 8 }}>
            <CalendarCheckIcon size={34} color="#cbd5e1" />
            <b>{filtered ? "Nothing matches these filters" : "Nothing overdue. Great job!"}</b>
            {filtered && <button className="btn sm" onClick={clear}><FilterXIcon size={14} /> Clear filters</button>}
          </div>
        ) : (
          <div className="tbl-wrap tbl-scroll">
            <table className="tbl">
              <thead><tr>
                {!isAgent && <th style={{ width: 36 }}><input type="checkbox" className="cb" aria-label="Select all on this page" checked={paged.length > 0 && paged.every((r) => sel.has(r.lead.id))} onChange={(e) => sel.setAll(paged.map((r) => r.lead.id), e.target.checked)} /></th>}
                <th className="lv-sn">#</th><th>Lead</th><th>Late by</th><th>Was due</th><th>Status</th><th>Last note</th>{!isAgent && <th>Assigned to</th>}<th style={{ textAlign: "right" }}>Actions</th>
              </tr></thead>
              <tbody>
                {paged.map(({ lead: l, f }, i) => {
                  const a = AGES.find((x) => x.test(f.lateHrs ?? 0))!;
                  return (
                    <tr key={l.id} className={sel.has(l.id) ? "sel" : ""}>
                      {!isAgent && <td><input type="checkbox" className="cb" aria-label={`Select ${l.name}`} checked={sel.has(l.id)} onChange={() => sel.toggle(l.id)} /></td>}
                      <td className="lv-sn">{page * pageSize + i + 1}</td>
                      <td><button className="b lv-namebtn" onClick={() => view(l)}>{l.name}</button><div className="xs muted nowrap-text">+91 {l.mobile}</div></td>
                      <td><span className="badge" style={{ background: `${a.color}18`, color: a.color }}>{lateText(f.lateHrs)}</span></td>
                      <td className="small" style={{ whiteSpace: "nowrap" }}>{f.when}</td>
                      <td><StatusPill id={l.status} /></td>
                      <td className="small"><Truncate text={remarkOf(l)} max={220} /></td>
                      {!isAgent && <td className="small" style={{ whiteSpace: "nowrap" }}>{l.owner ?? <span className="faint">Unassigned</span>}</td>}
                      <td>
                        <div className="row nowrap" style={{ gap: 6, justifyContent: "flex-end" }}>
                          <Link className="lv-icon wa" title="WhatsApp" aria-label="WhatsApp" href="/whatsapp"><WhatsAppIcon size={16} /></Link>
                          <Menu trigger={<button className="lv-more-btn">Move <ChevronDownIcon size={13} /></button>} header={<b className="small">New follow-up time</b>}
                            items={[
                              { label: "Today, 6 PM", onClick: () => move([l.id], followUpAt(20, 18), "Customer busy") },
                              { label: "Tomorrow, 11 AM", onClick: () => move([l.id], followUpAt(21, 11), "Moved to tomorrow") },
                              { label: "Next week", onClick: () => move([l.id], followUpAt(27, 11), "Moved to next week") },
                            ]} />
                          <button className="btn primary sm" onClick={() => setUpdating(l)}>Update</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && <Pagination sticky={false} page={page} pageSize={pageSize} total={rows.length} onPage={setPage} onPageSize={setPageSize} />}
      </div>

      {updating && (
        <UpdateLeadModal lead={updating} campaign={updating.campaign} onClose={() => setUpdating(null)} onSave={() => {
          const after = followUps()[updating.id]; toast({ title: `${updating.name} updated`, sub: !after ? "No longer overdue" : after.overdue ? "Follow-up not changed" : `Next follow-up: ${after.when}` }); setUpdating(null);
        }} />
      )}
    </Page>
  );
}
