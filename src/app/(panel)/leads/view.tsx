"use client";

import { uiZoom } from "@/lib/ui-zoom";
import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AlarmClockIcon, ArrowDownIcon, ArrowLeftRightIcon, ArrowUpIcon, CalendarClockIcon, CheckIcon, ChevronDownIcon, CircleDotIcon, Columns3Icon, CopyIcon,
  DownloadIcon, EyeIcon, FilterXIcon, InboxIcon, LockIcon, MailIcon, MessageCircleIcon, PlayIcon, PlusIcon, RowsIcon, SlidersHorizontalIcon,
  UploadIcon, UserPlusIcon, UsersIcon, XIcon,
} from "lucide-react";
import { Page, useUser } from "@/components/shell";
import { Floating, Menu, useSelection, useToast } from "@/components/interactive";
import { useTeam } from "@/lib/team";
import { BUILTIN_COLUMNS, columnOrder, locationOf, moveColumn, saveLeadCols, useLeadCols } from "@/lib/lead-fields";
import { saveStatusConfig, tabStatuses, useStatusConfig, isFixedStatus } from "@/lib/status-config";
import { StatusPill } from "@/components/status-fields";
import { addImportedLeads, useImportedLeads } from "@/lib/imported-leads";
import { AssignOnePopover, TranscriptDrawer, TransferToCampaignModal, UpdateLeadModal } from "@/components/lead-modals";
import { ComposeEmail } from "@/components/email-compose";
import { AddLeadModal } from "@/components/add-lead-modal";
import { useLeadView } from "@/components/lead-view";
import { AssignLeadsModal } from "@/components/assign-leads-modal";
import { ALL_LEADS, ALL_LEAD_COUNTS, CAMPAIGNS, LEAD_EMAILS, SAMPLE_LEADS, STATUSES, type Lead } from "@/lib/data";
import { Pagination } from "@/components/pagination";
import { NEXT, addedOf, platformOf, remarkOf } from "@/lib/lead-meta";
import { Truncate } from "@/components/truncate";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";

type M = null | "assign-many" | "assign-count" | "transcript" | "transfer" | "update";
const PRESELECT: Record<string, string[]> = {
  "assign-many": ALL_LEADS.slice(0, 9).map((l) => l.id),
  transfer: ["ravi-kulkarni", "anita-rao", "deepak-singh", "pooja-shah", "irfan-ali", "shreya-m", "nikhil-bose"],
};


const ADDED = ["Any time", "Today", "Yesterday", "This week", "Custom range"] as const;

/** Extra filters shown in the filter bar. */
type Adv = {
  name: string; mobile: string; addedFrom: string; addedTo: string;
  follow: "any" | "overdue" | "today" | "upcoming" | "none"; role: string;
  platform: "any" | "Facebook" | "Instagram" | "Other"; recording: "any" | "yes" | "no"; email: "any" | "yes" | "no";
  activity: "any" | "today" | "recent" | "idle3" | "idle7"; calls: "any" | "0" | "1-2" | "3+";
  sort: "newest" | "oldest" | "follow" | "name";
};
const NO_ADV: Adv = { name: "", mobile: "", addedFrom: "", addedTo: "", follow: "any", role: "any", platform: "any", recording: "any", email: "any", activity: "any", calls: "any", sort: "newest" };
const ACTIVITY_LABEL: Record<Adv["activity"], string> = { any: "Any time", today: "Today", recent: "Last 3 days", idle3: "No activity 3+ days", idle7: "No activity 7+ days" };
const SORT_LABEL: Record<Adv["sort"], string> = { newest: "Newest", oldest: "Oldest", follow: "Follow-up first", name: "Name A–Z" };
/** days since last activity, from strings like "Today, 04:12 pm", "Yesterday, …", "17 Dec, …" (demo "today" = 20 Dec) */
const idleDays = (activity: string) => /^(Today|Just now)/.test(activity) ? 0 : activity.startsWith("Yesterday") ? 1 : (m => (m ? 20 - Number(m[1]) : 30))(/^(\d+) Dec/.exec(activity));
/** sortable time for "20 Dec, 10:42 AM" */
const addedTs = (id: string) => { const m = /^(\d+) Dec, (\d+):(\d+) (AM|PM)/i.exec(addedOf(id).at); if (!m) return 9e9; const h = (Number(m[2]) % 12) + (/pm/i.test(m[4]) ? 12 : 0); return Number(m[1]) * 1440 + h * 60 + Number(m[3]); };
const sortRows = (rows: Lead[], by: Adv["sort"]) => [...rows].sort((a, b) =>
  by === "name" ? a.name.localeCompare(b.name) : by === "oldest" ? addedTs(a.id) - addedTs(b.id) : by === "follow" ? followRank(a.id) - followRank(b.id) : addedTs(b.id) - addedTs(a.id));
const followRank = (id: string) => (NEXT[id]?.overdue ? 0 : NEXT[id]?.today ? 1 : NEXT[id] ? 2 : 3);
const FOLLOW_LABEL: Record<Adv["follow"], string> = { any: "Any", overdue: "Overdue", today: "Today", upcoming: "Upcoming", none: "No follow-up" };
/** "20 Dec, 10:42 AM" → "2026-12-20" (demo data is all December 2026). */
const addedKey = (id: string) => { const m = /^(\d+) Dec/.exec(addedOf(id).at); return m ? `2026-12-${m[1].padStart(2, "0")}` : "2026-12-20"; };
const fmtDay = (k: string) => new Date(k + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function AllLeads({ open, status: startStatus }: { open?: string; status?: string }) {
  const user = useUser();
  const isAgent = user?.role === "agent";
  const toast = useToast();
  const [rows, setRows] = useState<Lead[]>(() =>
    open === "result"
      ? ALL_LEADS.map((l) => (["ravi-kulkarni", "deepak-singh", "pooja-shah", "irfan-ali", "nikhil-bose", "lata-menon"].includes(l.id) ? { ...l, campaign: "→ Skyline Heights – Instagram" } : l))
      : [...ALL_LEADS, ...SAMPLE_LEADS],
  );
  // leads from Import / Add lead (saved on this device in the demo) go on top
  const imported = useImportedLeads();
  const importedIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    setRows((rs) => {
      const keep = rs.filter((r) => !importedIds.current.has(r.id) || imported.some((l) => l.id === r.id));
      const add = imported.filter((l) => !keep.some((r) => r.id === l.id));
      importedIds.current = new Set(imported.map((l) => l.id));
      return [...add, ...keep];
    });
  }, [imported]);
  const [highlight, setHighlight] = useState<string[]>(open === "result" ? ["ravi-kulkarni", "deepak-singh", "pooja-shah", "irfan-ali", "nikhil-bose", "lata-menon"] : []);

  // filters
  const [statuses, setStatuses] = useState<string[]>(startStatus ? [startStatus] : []);
  const cfg = useStatusConfig();
  const tabs = tabStatuses(cfg);
  const [tabsOpen, setTabsOpen] = useState(false);
  const tabsBtn = useRef<HTMLButtonElement>(null);
  const [adv, setAdv] = useState<Adv>(NO_ADV);
  const { roles, members } = useTeam();
  const [moreOpen, setMoreOpen] = useState(false);
  const lf = useLeadCols();
  const { view: openLeadView } = useLeadView();
  const peek = (r: Lead) => openLeadView(r, { onSaved: (st, det) => {
    setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, status: st, name: det?.name || x.name, activity: "Just now", activitySub: "Updated by you" } : x)));
    flash([r.id]); toast({ title: `${det?.name || r.name} updated`, sub: st === r.status ? "Details saved" : `Status → ${STATUSES.find((x) => x.id === st)?.name ?? st}` });
  } });
  const show = (id: string) => !lf.hidden.includes(id);
  // every column this person can have, in the saved order (agents have no "Assigned to")
  const colIds = columnOrder(lf).filter((id) => !(isAgent && id === "assigned"));
  const colLabel = (id: string) => BUILTIN_COLUMNS.find((c) => c.id === id)?.label ?? lf.custom.find((c) => c.id === id)?.label ?? id;
  const shownCols = colIds.filter(show);
  const [colsOpen, setColsOpen] = useState(false);
  const colsBtn = useRef<HTMLButtonElement>(null);
  const [q, setQ] = useState("");
  const [campaign, setCampaign] = useState("All");
  const [owner, setOwner] = useState("Anyone");
  const [added, setAdded] = useState<(typeof ADDED)[number]>("Any time");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const scrollBox = useRef<HTMLDivElement>(null);
  const assignCell = useRef<HTMLTableCellElement>(null);

  const [modal, setModal] = useState<M>((["assign-many", "transcript", "transfer"].includes(open ?? "") ? open : null) as M);
  const [active, setActive] = useState<Lead>(ALL_LEADS[0]);
  const [assignOne, setAssignOne] = useState<string | null>(open === "assign-one" ? "anita-rao" : null);
  const sel = useSelection(PRESELECT[open ?? ""] ?? []);
  const [selectAll, setSelectAll] = useState(false);
  const [emailLead, setEmailLead] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const mine = useMemo(() => rows.filter((r) => !isAgent || r.owner === user?.name), [rows, isAgent, user?.name]);
  const owners = useMemo(() => [...new Set(rows.map((r) => r.owner).filter(Boolean))] as string[], [rows]);

  const visible = useMemo(() => sortRows(mine.filter((r) =>
    (!statuses.length || statuses.includes(r.status)) &&
    (!adv.name || r.name.toLowerCase().includes(adv.name.toLowerCase().trim())) &&
    (!adv.mobile || r.mobile.replace(/\D/g, "").includes(adv.mobile.replace(/\D/g, "").slice(-4))) &&
    (!adv.addedFrom || addedKey(r.id) >= adv.addedFrom) && (!adv.addedTo || addedKey(r.id) <= adv.addedTo) &&
    (adv.follow === "any" || (adv.follow === "none" ? !NEXT[r.id] : adv.follow === "overdue" ? !!NEXT[r.id]?.overdue : adv.follow === "today" ? !!NEXT[r.id]?.today : !!NEXT[r.id] && !NEXT[r.id].overdue && !NEXT[r.id].today)) &&
    (adv.role === "any" || (adv.role === "unassigned" ? !r.owner : members.find((m) => m.name === r.owner)?.roleId === adv.role)) &&
    (adv.platform === "any" || (adv.platform === "Other" ? !/Facebook|Instagram/.test(r.campaign) : r.campaign.includes(adv.platform))) &&
    (adv.recording === "any" || (adv.recording === "yes") === r.recordings > 0) &&
    (adv.email === "any" || (adv.email === "yes") === !!LEAD_EMAILS[r.id]) &&
    (adv.activity === "any" || (adv.activity === "today" ? idleDays(r.activity) === 0 : adv.activity === "recent" ? idleDays(r.activity) <= 3 : adv.activity === "idle3" ? idleDays(r.activity) >= 3 : idleDays(r.activity) >= 7)) &&
    (adv.calls === "any" || (adv.calls === "0" ? r.recordings === 0 : adv.calls === "1-2" ? r.recordings >= 1 && r.recordings <= 2 : r.recordings >= 3)) &&
    (campaign === "All" || r.campaign.includes(campaign)) &&
    (owner === "Anyone" || (owner === "Unassigned" ? !r.owner : r.owner === owner)) &&
    (added === "Any time" || added === "Custom range" || (added === "Today" ? addedOf(r.id).day === "today" : added === "Yesterday" ? addedOf(r.id).day === "yesterday" : addedOf(r.id).day !== "older")) &&
    (r.name + r.mobile + (LEAD_EMAILS[r.id] ?? "")).toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, ""))), adv.sort), [mine, statuses, adv, members, campaign, owner, added, q]);

  const pageRows = visible.slice(page * pageSize, page * pageSize + pageSize);
  const roleName = (id: string) => (id === "unassigned" ? "Unassigned" : roles.find((x) => x.id === id)?.name ?? id);
  const setA = (patch: Partial<Adv>) => { setAdv({ ...adv, ...patch }); setPage(0); };
  // every active filter as a removable chip
  const chips: { key: string; label: string; clear: () => void }[] = [
    ...(q ? [{ key: "q", label: `Search: “${q}”`, clear: () => setQ("") }] : []),
    ...statuses.map((id) => ({ key: `s-${id}`, label: `Status: ${STATUSES.find((x) => x.id === id)?.name}`, clear: () => setStatuses(statuses.filter((x) => x !== id)) })),
    ...(campaign !== "All" ? [{ key: "c", label: `Campaign: ${campaign}`, clear: () => setCampaign("All") }] : []),
    ...(owner !== "Anyone" ? [{ key: "o", label: `Assigned to: ${owner}`, clear: () => setOwner("Anyone") }] : []),
    ...(added !== "Any time" && added !== "Custom range" ? [{ key: "a", label: `Added: ${added}`, clear: () => setAdded("Any time") }] : []),
    ...(adv.name ? [{ key: "n", label: `Name has “${adv.name}”`, clear: () => setA({ name: "" }) }] : []),
    ...(adv.mobile ? [{ key: "m", label: `Mobile has “${adv.mobile}”`, clear: () => setA({ mobile: "" }) }] : []),
    ...(adv.addedFrom || adv.addedTo ? [{ key: "d", label: `Added ${adv.addedFrom ? fmtDay(adv.addedFrom) : "…"} – ${adv.addedTo ? fmtDay(adv.addedTo) : "today"}`, clear: () => setA({ addedFrom: "", addedTo: "" }) }] : []),
    ...(adv.follow !== "any" ? [{ key: "f", label: `Follow-up: ${FOLLOW_LABEL[adv.follow]}`, clear: () => setA({ follow: "any" }) }] : []),
    ...(adv.role !== "any" ? [{ key: "r", label: `Role: ${roleName(adv.role)}`, clear: () => setA({ role: "any" }) }] : []),
    ...(adv.platform !== "any" ? [{ key: "p", label: `Platform: ${adv.platform}`, clear: () => setA({ platform: "any" }) }] : []),
    ...(adv.recording !== "any" ? [{ key: "rec", label: adv.recording === "yes" ? "Has recording" : "No recording", clear: () => setA({ recording: "any" }) }] : []),
    ...(adv.email !== "any" ? [{ key: "e", label: adv.email === "yes" ? "Has email" : "No email", clear: () => setA({ email: "any" }) }] : []),
    ...(adv.activity !== "any" ? [{ key: "act", label: `Last activity: ${ACTIVITY_LABEL[adv.activity]}`, clear: () => setA({ activity: "any" }) }] : []),
    ...(adv.calls !== "any" ? [{ key: "calls", label: `Calls made: ${adv.calls === "0" ? "none" : adv.calls}`, clear: () => setA({ calls: "any" }) }] : []),
    ...(adv.sort !== "newest" ? [{ key: "sort", label: `Sorted: ${SORT_LABEL[adv.sort]}`, clear: () => setA({ sort: "newest" }) }] : []),
  ];
  const filtersOn = chips.length > 0;
  const moreCount = [adv.role !== "any", adv.activity !== "any", adv.calls !== "any", adv.platform !== "any", adv.recording !== "any", adv.email !== "any"].filter(Boolean).length;
  const clearFilters = () => { setStatuses([]); setAdv(NO_ADV); setCampaign("All"); setOwner("Anyone"); setAdded("Any time"); setQ(""); setPage(0); };
  const toggleStatus = (id: string) => { setStatuses(statuses.includes(id) ? statuses.filter((x) => x !== id) : [...statuses, id]); setPage(0); };
  // the table fills exactly the space left on screen, so only the rows scroll (never the page)
  const [boxH, setBoxH] = useState<number>();
  useLayoutEffect(() => {
    const fit = () => {
      const el = scrollBox.current; if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const pager = (el.nextElementSibling as HTMLElement | null)?.offsetHeight ?? 52;
      // screen pixels → panel pixels (the panel is zoomed out on laptops)
      setBoxH(Math.max(300, Math.floor((window.innerHeight - top - 18) / uiZoom() - pager)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [added, filtersOn, sel.size, visible.length > 0, moreOpen]);
  // count per tab (demo totals for the built-in statuses, real count for the client's own)
  const tabCount = (id: string) => (isAgent ? mine.filter((r) => r.status === id).length : ALL_LEAD_COUNTS[id] ?? rows.filter((r) => r.status === id).length);
  const tabLabel = statuses.length === 1 ? cfg.statuses.find((x) => x.id === statuses[0])?.name ?? "Leads" : "All leads";
  // move a tab up or down (New stays first, right after All)
  const moveTab = (id: string, dir: -1 | 1) => {
    const list = [...cfg.statuses]; const i = list.findIndex((x) => x.id === id); const j = i + dir;
    if (j < 1 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    saveStatusConfig({ statuses: list });
  };
  const count = selectAll ? 4402 : open === "assign-many" && sel.size === 9 ? 25 : open === "transfer" && sel.size === 7 ? 8 : sel.size;

  const flash = (ids: string[]) => { setHighlight(ids); setTimeout(() => setHighlight([]), 4000); };
  const undoable = (title: string, sub: string, before: Lead[]) => toast({ title, sub, actions: [{ label: "Undo", light: true, onClick: () => { setRows(before); toast({ title: "Undone — everything is back as before" }); } }] });
  const doAssignOne = (lead: Lead, to: string) => {
    const before = rows;
    setRows(rows.map((r) => (r.id === lead.id ? { ...r, owner: to === "Unassigned" ? null : to, role: "Telecaller" } : r)));
    setAssignOne(null); flash([lead.id]);
    undoable(`${lead.name} assigned to ${to}`, "Status kept · follow-up moved", before);
  };
  const setF = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(0); };

  return (
    <Page title="All Leads" count={ALL_LEAD_COUNTS.all} actions={<>
      {!isAgent && <button className="btn sm" onClick={() => toast({ title: "Export started", sub: `${visible.length} leads in this view · download link in a minute` })}><DownloadIcon size={14} /> Export</button>}
      {!isAgent && <Link href="/import" className="btn sm"><UploadIcon size={14} /> Import</Link>}
      {!isAgent && <button className="btn sm" onClick={() => setModal("assign-count")}><UsersIcon size={14} /> Assign leads</button>}
      <button className="btn primary sm" onClick={() => setAdding(true)}><UserPlusIcon size={14} /> Add lead</button>
    </>}>

      {/* ── Filters, sort and columns: everything sits up here, the tabs row below only has tabs ── */}
      <div className="card lv-toolbar">
        <div className="lv-filters">
          <SearchBox value={q} onChange={setF(setQ)} placeholder="Name, phone or email" />
          <Pick label="Campaign" value={campaign} onChange={setF(setCampaign)} options={["All", ...CAMPAIGNS.map((c) => c.name)]} />
          {!isAgent && <Pick label="Assigned" value={owner} onChange={setF(setOwner)} options={["Anyone", "Unassigned", ...owners]} />}
          <Select label="Added" value={added} onChange={(v) => { setAdded(v as (typeof ADDED)[number]); if (v !== "Custom range") setA({ addedFrom: "", addedTo: "" }); setPage(0); }} options={[...ADDED]} />
          {added === "Custom range" && (
            <span className="lv-range">
              <input type="date" aria-label="Added from" value={adv.addedFrom} onChange={(e) => setA({ addedFrom: e.target.value })} />
              <span className="muted">–</span>
              <input type="date" aria-label="Added to" value={adv.addedTo} onChange={(e) => setA({ addedTo: e.target.value })} />
            </span>
          )}
          <Select label="Follow-up" value={adv.follow} onChange={(v) => setA({ follow: v as Adv["follow"] })} options={(Object.keys(FOLLOW_LABEL) as Adv["follow"][]).map((k) => ({ value: k, label: FOLLOW_LABEL[k] }))} />
          <button className={`lv-morefilters ${moreOpen ? "open" : ""} ${moreCount ? "on" : ""}`} onClick={() => setMoreOpen(!moreOpen)} aria-expanded={moreOpen}>
            <SlidersHorizontalIcon size={14} /> More{moreCount > 0 && <span className="lv-more-n">{moreCount}</span>}<ChevronDownIcon size={14} className="lv-mf-chev" />
          </button>
          {filtersOn && <button className="lv-clear" title="Clear all filters" aria-label="Clear all filters" onClick={clearFilters}><FilterXIcon size={15} /></button>}
          <span className="lv-tools">
            <span className="lv-sortwrap"><Select label="Sort" value={adv.sort} onChange={(v) => setA({ sort: v as Adv["sort"] })} options={(Object.keys(SORT_LABEL) as Adv["sort"][]).map((k) => ({ value: k, label: SORT_LABEL[k] }))} /></span>
            {!isAgent && <button ref={tabsBtn} className="lv-cols" onClick={() => setTabsOpen(!tabsOpen)} aria-expanded={tabsOpen} title="Choose and order the status tabs"><RowsIcon size={15} /><span className="lv-btxt">Tabs</span></button>}
            <button ref={colsBtn} className="lv-cols" onClick={() => setColsOpen(!colsOpen)} aria-expanded={colsOpen} title="Show or hide columns"><Columns3Icon size={15} /><span className="lv-btxt">Columns</span></button>
          </span>
        </div>
        {moreOpen && (
          <div className="lv-filters lv-filters-more">
            {!isAgent && <Select label="Role" value={adv.role} onChange={(v) => setA({ role: v })} options={[{ value: "any", label: "Any" }, { value: "unassigned", label: "Unassigned" }, ...roles.filter((x) => !x.locked).map((x) => ({ value: x.id, label: x.name, dot: x.color }))]} />}
            <Select label="Activity" value={adv.activity} onChange={(v) => setA({ activity: v as Adv["activity"] })} options={(Object.keys(ACTIVITY_LABEL) as Adv["activity"][]).map((k) => ({ value: k, label: k === "any" ? "Any" : ACTIVITY_LABEL[k] }))} />
            <Select label="Calls" value={adv.calls} onChange={(v) => setA({ calls: v as Adv["calls"] })} options={[{ value: "any", label: "Any" }, { value: "0", label: "Never called" }, { value: "1-2", label: "1–2 calls" }, { value: "3+", label: "3 or more" }]} />
            <Select label="Platform" value={adv.platform} onChange={(v) => setA({ platform: v as Adv["platform"] })} options={[{ value: "any", label: "Any" }, "Facebook", "Instagram", "Other"]} />
            <Select label="Recording" value={adv.recording} onChange={(v) => setA({ recording: v as Adv["recording"] })} options={[{ value: "any", label: "Any" }, { value: "yes", label: "Has recording" }, { value: "no", label: "No recording" }]} />
            <Select label="Email" value={adv.email} onChange={(v) => setA({ email: v as Adv["email"] })} options={[{ value: "any", label: "Any" }, { value: "yes", label: "Has email" }, { value: "no", label: "No email" }]} />
          </div>
        )}
        <Floating anchor={colsBtn} open={colsOpen} onClose={() => setColsOpen(false)} estHeight={460}>
          <div className="popover" style={{ right: 0, top: "100%", width: 290, maxHeight: 460, overflowY: "auto" }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <b className="small">Columns</b>
              {lf.order.length > 0 && <button className="lv-bulk-link xs" style={{ color: "var(--primary)" }} onClick={() => saveLeadCols({ order: [] })}>Reset order</button>}
            </div>
            <div className="xs muted" style={{ marginBottom: 8 }}>Tick the columns to show and use the arrows to change the order. <b>Lead</b> and <b>Actions</b> are fixed.</div>
            <div className="lv-taborder">
              <div className="lv-to-row fixed"><LockIcon size={13} /> <span style={{ flex: 1 }}>Lead name</span><span className="xs muted">fixed</span></div>
              {colIds.map((id, i) => {
                const own = lf.custom.some((c) => c.id === id);
                return (
                  <div key={id} className="lv-to-row">
                    <input type="checkbox" className="cb" checked={show(id)} aria-label={`Show ${colLabel(id)}`} onChange={() => saveLeadCols({ hidden: show(id) ? [...lf.hidden, id] : lf.hidden.filter((x) => x !== id) })} />
                    <span style={{ flex: 1, minWidth: 0, opacity: show(id) ? 1 : 0.5 }}>{colLabel(id)}{own && <span className="lv-own">own</span>}</span>
                    <span className="row nowrap" style={{ gap: 2 }}>
                      <button className="lv-to-btn" aria-label={`Move ${colLabel(id)} left`} title="Move left" disabled={i === 0} onClick={() => moveColumn(colIds, id, -1)}><ArrowUpIcon size={13} /></button>
                      <button className="lv-to-btn" aria-label={`Move ${colLabel(id)} right`} title="Move right" disabled={i === colIds.length - 1} onClick={() => moveColumn(colIds, id, 1)}><ArrowDownIcon size={13} /></button>
                    </span>
                  </div>
                );
              })}
              <div className="lv-to-row fixed"><LockIcon size={13} /> <span style={{ flex: 1 }}>Actions</span><span className="xs muted">fixed</span></div>
            </div>
            <div className="xs muted" style={{ marginTop: 8 }}>Make your own field from <b>Add lead</b> or <b>Import</b>.</div>
          </div>
        </Floating>
        <Floating anchor={tabsBtn} open={tabsOpen} onClose={() => setTabsOpen(false)} estHeight={460}>
          <div className="popover" style={{ right: 0, top: "100%", width: 290 }}>
            <b className="small">Status tabs</b>
            <div className="xs muted" style={{ marginBottom: 8 }}>Tick the tabs to show and use the arrows to change the order. <b>All</b> and <b>New</b> are fixed.</div>
            <div className="lv-taborder">
              <div className="lv-to-row fixed"><LockIcon size={13} /> <span style={{ flex: 1 }}>All</span><span className="xs muted">fixed</span></div>
              {cfg.statuses.filter((x) => x.active).map((x, i, arr) => {
                const fixed = isFixedStatus(x.id);
                return (
                  <div key={x.id} className={`lv-to-row ${fixed ? "fixed" : ""}`}>
                    {fixed ? <LockIcon size={13} /> : <input type="checkbox" className="cb" checked={!!x.tab} aria-label={`Show ${x.name} tab`} onChange={() => saveStatusConfig({ statuses: cfg.statuses.map((y) => (y.id === x.id ? { ...y, tab: !y.tab } : y)) })} />}
                    <span className="lv-tab-dot" style={{ ["--c" as string]: x.color }} />
                    <span style={{ flex: 1, opacity: fixed || x.tab ? 1 : 0.5 }}>{x.name}</span>
                    {fixed ? <span className="xs muted">fixed</span> : (
                      <span className="row nowrap" style={{ gap: 2 }}>
                        <button className="lv-to-btn" aria-label="Move up" disabled={i <= 1} onClick={() => moveTab(x.id, -1)}><ArrowUpIcon size={13} /></button>
                        <button className="lv-to-btn" aria-label="Move down" disabled={i === arr.length - 1} onClick={() => moveTab(x.id, 1)}><ArrowDownIcon size={13} /></button>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Floating>
      </div>

      {/* ── bulk bar ── */}
      {!isAgent && sel.size > 0 && (
        <div className="lv-bulk" role="toolbar" aria-label="Selected leads">
          <span className="lv-bulk-count"><CheckIcon size={14} /> {count.toLocaleString("en-IN")} selected</span>
          {!selectAll && sel.size === pageRows.length && <button className="lv-bulk-link" onClick={() => setSelectAll(true)}>Select all 4,402</button>}
          <span className="lv-bulk-sep" />
          <button className="lv-bulk-btn" onClick={() => setModal("assign-many")}><UsersIcon size={15} /> Assign</button>
          <button className="lv-bulk-btn" onClick={() => setModal("transfer")}><ArrowLeftRightIcon size={15} /> Move</button>
          <button className="lv-bulk-btn" onClick={() => { setActive(rows.find((r) => sel.has(r.id)) ?? rows[0]); setModal("update"); }}><CircleDotIcon size={15} /> Status</button>
          <button className="lv-bulk-btn" onClick={() => toast({ title: `Export of ${count.toLocaleString("en-IN")} leads started`, sub: "Download link in a minute" })}><DownloadIcon size={15} /> Export</button>
          <span className="lv-bulk-sep" />
          <button className="lv-bulk-x" aria-label="Clear selection" title="Clear selection" onClick={() => { sel.clear(); setSelectAll(false); }}><XIcon size={16} /></button>
        </div>
      )}

      {/* ── 3. Table ── */}
      <div className="card flush" style={{ overflow: "visible" }}>
        <div className="lv-tabs" role="tablist" aria-label="Status">
          {[{ id: "all", name: "All", color: "var(--primary)", n: isAgent ? mine.length : ALL_LEAD_COUNTS.all }, ...tabs.map((x) => ({ id: x.id, name: x.name, color: x.color, n: tabCount(x.id) }))].map((t) => {
            const on = t.id === "all" ? !statuses.length : statuses.length === 1 && statuses[0] === t.id;
            return (
              <button key={t.id} role="tab" aria-selected={on} className={`lv-tab ${on ? "on" : ""}`} style={{ ["--c" as string]: t.color }}
                onClick={() => { setStatuses(t.id === "all" ? [] : [t.id]); setPage(0); scrollBox.current?.scrollTo({ top: 0 }); }}>
                {t.id !== "all" && <span className="lv-tab-dot" />}{t.name}<span className="lv-tab-n">{t.n.toLocaleString("en-IN")}</span>
              </button>
            );
          })}
        </div>

        {visible.length === 0 ? (
          <div className="col" style={{ alignItems: "center", padding: "48px 20px", gap: 10 }}>
            <InboxIcon size={34} color="#cbd5e1" />
            <b>No leads here</b>
            <div className="small muted">{filtersOn ? "Try removing a filter." : "Nothing in this tab right now."}</div>
            {filtersOn && <button className="btn sm" onClick={clearFilters}><FilterXIcon size={14} /> Clear filters</button>}
          </div>
        ) : (
          <div className="lv-scroll" ref={scrollBox} style={boxH ? { maxHeight: boxH } : undefined}>
          <table className="tbl lv-table" style={{ ["--sl1" as string]: isAgent ? "0px" : "44px" }}>
            <thead>
              <tr>
                {!isAgent && <th className="lv-sl0" style={{ width: 36 }}><input type="checkbox" className="cb" aria-label="Select all on this page" checked={pageRows.every((r) => sel.has(r.id))} onChange={(e) => sel.setAll(pageRows.map((r) => r.id), e.target.checked)} /></th>}
                <th className="lv-sl1">Lead</th>
                {shownCols.map((id) => <th key={id}>{colLabel(id)}</th>)}
                <th className="lv-sr" style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => {
                const nx = NEXT[r.id];
                const email = LEAD_EMAILS[r.id];
                const cell = (id: string) => {
                  switch (id) {
                      case "mobile": return (
                        <td className="lv-mobile">+91 {r.mobile}</td>
                      );
                      case "email": return (
                        <td className="small">{email ? <Truncate text={email} max={180} /> : <span className="faint">—</span>}</td>
                      );
                      case "status": return (
                        <td><StatusPill id={r.status} /></td>
                      );
                      case "campaign": return (
                        <td className="small"><Truncate text={r.campaign} max={170} style={{ color: r.campaign.startsWith("→") ? "var(--green)" : undefined }} /></td>
                      );
                      case "platform": return (
                        <td className="small">{platformOf(r)}</td>
                      );
                      case "added": return (
                        <td className="lv-date">{addedOf(r.id).at}</td>
                      );
                      case "pincode": return (
                        <td className="lv-mobile">{locationOf(lf, r.id).pincode || <span className="faint">—</span>}</td>
                      );
                      case "state": return (
                        <td className="small nowrap">{locationOf(lf, r.id).state || <span className="faint">—</span>}</td>
                      );
                      case "followup": return (
                        <td>
                      {nx ? (
                        <span className={`lv-when ${nx.overdue ? "late" : nx.today ? "today" : ""}`}>
                          {nx.overdue ? <AlarmClockIcon size={13} /> : <CalendarClockIcon size={13} />}{nx.when}
                        </span>
                      ) : <span className="faint small">—</span>}
                    </td>
                      );
                      case "remarks": return (
                        <td className="small"><Truncate text={remarkOf(r)} max={220} /></td>
                      );
                      case "recording": return (
                        <td>
                      {r.recordings > 0
                        ? <button className="lv-rec" title="Play recording and see transcript" onClick={() => { setActive(r); setModal("transcript"); }}><PlayIcon size={12} /> {r.recordings} {r.recordings > 1 ? "calls" : "call"}</button>
                        : <span className="faint small">No recording</span>}
                    </td>
                      );
                      case "assigned": return (
                        <td style={{ position: "relative" }} ref={assignOne === r.id ? assignCell : undefined}>
                        {r.owner ? (
                          <button className="lv-owner" onClick={() => setAssignOne(assignOne === r.id ? null : r.id)} title="Change"><Truncate text={r.owner} max={130} /> <ChevronDownIcon size={12} /></button>
                        ) : (
                          <button className="btn xs" style={{ borderStyle: "dashed", color: "var(--primary)" }} onClick={() => setAssignOne(r.id)}><PlusIcon size={13} /> Assign</button>
                        )}
                        {assignOne === r.id && <Floating anchor={assignCell} open onClose={() => setAssignOne(null)} estHeight={330}><AssignOnePopover lead={r} onClose={() => setAssignOne(null)} onDone={(to) => doAssignOne(r, to)} /></Floating>}
                      </td>
                      );
                    default: return <td className="small">{lf.extra[r.id]?.[id] ? <Truncate text={lf.extra[r.id][id]} max={180} /> : <span className="faint">—</span>}</td>;
                  }
                };
                return (
                  <tr key={r.id} className={highlight.includes(r.id) ? "hl" : sel.has(r.id) ? "sel" : ""}>
                    {!isAgent && <td className="lv-sl0"><input type="checkbox" className="cb" aria-label={`Select ${r.name}`} checked={sel.has(r.id)} onChange={() => sel.toggle(r.id)} /></td>}
                    <td className="lv-sl1">
                      <button type="button" className="b lv-name lv-namebtn" onClick={() => peek(r)} title="View lead"><Truncate text={r.name} max={190} /></button>
                    </td>
                    {shownCols.map((id) => <Fragment key={id}>{cell(id)}</Fragment>)}
                    <td className="lv-sr">
                      <div className="row nowrap" style={{ gap: 4, justifyContent: "flex-end" }}>
                        <Link className="lv-icon wa" title="WhatsApp" aria-label="WhatsApp" href="/whatsapp"><MessageCircleIcon size={15} /></Link>
                        <button className="lv-icon" title={email ? `Email ${email}` : "No email"} aria-label="Email" disabled={!email} onClick={() => setEmailLead(r.id)}><MailIcon size={15} /></button>
                        <button className="lv-icon" title="View lead" aria-label="View lead" onClick={() => peek(r)}><EyeIcon size={15} /></button>
                        <button className="btn primary sm" style={{ marginLeft: 4 }} onClick={() => { setActive(r); setModal("update"); }}>Update</button>
                        <Menu trigger={<button className="lv-more-btn" aria-label="More actions">More <ChevronDownIcon size={13} /></button>}
                          header={<><b className="small" style={{ display: "block" }}>{r.name}</b><span className="xs muted">+91 {r.mobile}</span></>}
                          items={[
                            { label: "View lead", icon: <EyeIcon size={15} />, onClick: () => peek(r) },
                            { label: "Send email", icon: <MailIcon size={15} />, disabled: !email, hint: email ? undefined : "no email", onClick: () => setEmailLead(r.id) },
                            { label: "Recordings & transcript", icon: <PlayIcon size={15} />, disabled: !r.recordings, hint: r.recordings ? String(r.recordings) : "none", onClick: () => { setActive(r); setModal("transcript"); } },
                            "divider",
                            ...(!isAgent ? [
                              { label: r.owner ? "Re-assign" : "Assign", icon: <UserPlusIcon size={15} />, onClick: () => setAssignOne(r.id) },
                              { label: "Move to campaign", icon: <ArrowLeftRightIcon size={15} />, onClick: () => { sel.setAll([r.id], true); setModal("transfer"); } },
                            ] : []),
                            { label: "Copy mobile number", icon: <CopyIcon size={15} />, onClick: () => { navigator.clipboard?.writeText(`+91${r.mobile}`); toast({ title: "Mobile number copied", sub: `+91 ${r.mobile}` }); } },
                          ]} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}

        {visible.length > 0 && (
          <Pagination sticky={false} page={page} pageSize={pageSize} total={visible.length} onPage={(n) => { setPage(n); scrollBox.current?.scrollTo({ top: 0 }); }} onPageSize={(n) => { setPageSize(n); scrollBox.current?.scrollTo({ top: 0 }); }}
            label={<>{tabLabel}{filtersOn ? " (filtered)" : ""}</>} />
        )}
      </div>

      {(modal === "assign-many" || modal === "assign-count") && (
        <AssignLeadsModal selected={count} defaultMode={modal === "assign-count" ? "count" : "selected"} onClose={() => setModal(null)} onDone={(a) => {
          const before = rows;
          // which rows get the new owner: the ticked ones, or the first N from the chosen status list
          let ids: string[];
          if (a.mode === "selected") ids = [...sel.sel];
          else {
            const pool = rows.filter((r) => (a.status === "all" || r.status === a.status) && (!a.onlyUnassigned || !r.owner));
            ids = (a.order === "oldest" ? [...pool].reverse() : pool).slice(0, a.count).map((r) => r.id);
          }
          setRows(rows.map((r) => (ids.includes(r.id) ? { ...r, owner: a.user, role: "Telecaller", activity: "Just now", activitySub: "Assigned" } : r)));
          setModal(null); sel.clear(); setSelectAll(false); flash(ids);
          const st = a.status === "all" ? "" : `${STATUSES.find((x) => x.id === a.status)?.name} `;
          undoable(
            `${a.count.toLocaleString("en-IN")} ${a.mode === "count" ? st : ""}leads assigned to ${a.user}`,
            a.mode === "count" ? `Picked ${a.order} first${a.onlyUnassigned ? " · only unassigned" : ""} · status kept` : "Status kept · owners notified",
            before,
          );
        }} />
      )}
      {modal === "transfer" && (
        <TransferToCampaignModal count={count} onClose={() => setModal(null)} onDone={(dest, moved) => {
          const before = rows; const ids = [...sel.sel];
          setRows(rows.map((r) => (sel.has(r.id) ? { ...r, campaign: `→ ${dest}` } : r)));
          setModal(null); sel.clear(); flash(ids);
          undoable(`${moved} leads moved to ${dest}`, "Status New · unassigned · history kept", before);
        }} />
      )}
      {modal === "transcript" && (
        <TranscriptDrawer lead={active} onClose={() => setModal(null)}
          onPrev={() => { const i = visible.findIndex((v) => v.id === active.id); setActive(visible[(i - 1 + visible.length) % visible.length]); }}
          onNext={() => { const i = visible.findIndex((v) => v.id === active.id); setActive(visible[(i + 1) % visible.length]); }}
          onAction={(a) => { if (a === "update") setModal("update"); else if (a === "transfer") { sel.setAll([active.id], true); setModal("transfer"); } else { setModal(null); setAssignOne(active.id); } }} />
      )}
      {modal === "update" && (
        <UpdateLeadModal lead={active} campaign={active.campaign} onClose={() => setModal(null)} onSave={(s, det) => {
          setRows(rows.map((r) => (r.id === active.id ? { ...r, status: s, name: det?.name || r.name, activity: "Just now", activitySub: "Updated by you" } : r)));
          setModal(null); flash([active.id]);
          toast({ title: `${det?.name || active.name} updated`, sub: s === active.status ? "Details saved" : `Status → ${STATUSES.find((x) => x.id === s)?.name ?? s}` });
        }} />
      )}
      {open === "result" && highlight.length > 0 && <ResultToast onUndo={() => { setRows(ALL_LEADS); setHighlight([]); }} />}
      <ComposeEmail open={!!emailLead} onClose={() => setEmailLead(null)} leadId={emailLead}
        onSent={(e) => { setEmailLead(null); toast({ title: `Email sent to ${ALL_LEADS.find((l) => l.id === e.leadId)?.name}`, sub: `From ${e.from.address} · saved on the lead's timeline` }); }} />
      <AddLeadModal open={adding} onClose={() => setAdding(false)} onAdd={(lead, email, place) => {
        saveLeadCols({ values: { ...lf.values, [lead.id]: place } });
        addImportedLeads([lead], email ? { [lead.id]: email } : {}); clearFilters(); flash([lead.id]); setAdding(false);
        toast({ title: `${lead.name} added`, sub: lead.owner ? `Assigned to ${lead.owner}` : "Unassigned · assign from the table" });
      }} />
    </Page>
  );
}

/** A labelled dropdown filter, e.g. "Assigned to  Anyone", with search inside. */
function Pick({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return <Select label={label} value={value} options={options} onChange={onChange} />;
}

function ResultToast({ onUndo }: { onUndo: () => void }) {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <div className="toast-wrap">
      <div className="toast">
        <span className="green"><CheckIcon size={16} /></span>
        <div style={{ flex: 1 }}><div className="b">7 leads moved to Skyline Heights – Instagram</div><div className="xs" style={{ color: "#cbd5e1" }}>Status New · unassigned · history kept</div></div>
        <button className="btn sm light" onClick={() => { onUndo(); setShown(false); }}>Undo</button>
        <button className="btn sm" onClick={() => setShown(false)}>Close</button>
      </div>
    </div>
  );
}
