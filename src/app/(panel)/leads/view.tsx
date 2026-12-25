"use client";

import { uiZoom } from "@/lib/ui-zoom";
import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownIcon, ArrowLeftRightIcon, ArrowUpIcon, CheckIcon, ChevronDownIcon, CircleDotIcon, Columns3Icon, CopyIcon,
  DownloadIcon, EyeIcon, FilterXIcon, GripVerticalIcon, InboxIcon, LockIcon, MailIcon, PlayIcon, PlusIcon, RowsIcon, SlidersHorizontalIcon,
  UploadIcon, UserPlusIcon, UsersIcon, XIcon,
} from "lucide-react";
import { Page, useUser } from "@/components/shell";
import { Floating, Menu, movedTo, useDragSort, useSelection, useToast } from "@/components/interactive";
import { useTeam } from "@/lib/team";
import { BUILTIN_COLUMNS, columnOrder, fieldValue, leadFilters, locationOf, saveColumnOrder, saveLeadCols, topFilters, useLeadCols } from "@/lib/lead-fields";
import { isYesNo } from "@/lib/field-types";
import { isOn, matchField, type FilterValue } from "@/lib/lead-filters";
import { builtinFilters } from "@/lib/builtin-filters";
import { FieldFilter, type LeadValues } from "@/components/field-filter";
import { AllFilters, FilterChips } from "@/components/all-filters";
import { FieldValue } from "@/components/custom-fields";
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
import { FollowUpButton } from "@/components/follow-up";
import { useFollowUps } from "@/lib/follow-ups";
import { type FollowUp, addedOf, platformOf, remarkOf } from "@/lib/lead-meta";
import { Truncate } from "@/components/truncate";
import { WhatsAppModal } from "@/components/whatsapp-chat";
import { WhatsAppIcon } from "@/components/icons";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";

type M = null | "assign-many" | "assign-count" | "transcript" | "transfer" | "update";
const PRESELECT: Record<string, string[]> = {
  "assign-many": ALL_LEADS.slice(0, 9).map((l) => l.id),
  transfer: ["ravi-kulkarni", "anita-rao", "deepak-singh", "pooja-shah", "irfan-ali", "shreya-m", "nikhil-bose"],
};

type Sort = "newest" | "oldest" | "follow" | "name";
const SORT_LABEL: Record<Sort, string> = { newest: "Newest", oldest: "Oldest", follow: "Follow-up first", name: "Name A–Z" };
/** sortable time for "20 Dec, 10:42 AM" */
const addedTs = (id: string) => { const m = /^(\d+) Dec, (\d+):(\d+) (AM|PM)/i.exec(addedOf(id).at); if (!m) return 9e9; const h = (Number(m[2]) % 12) + (/pm/i.test(m[4]) ? 12 : 0); return Number(m[1]) * 1440 + h * 60 + Number(m[3]); };
const sortRows = (rows: Lead[], by: Sort, next: Record<string, FollowUp>) => [...rows].sort((a, b) =>
  by === "name" ? a.name.localeCompare(b.name) : by === "oldest" ? addedTs(a.id) - addedTs(b.id) : by === "follow" ? followRank(next[a.id]) - followRank(next[b.id]) : addedTs(b.id) - addedTs(a.id));
const followRank = (f?: FollowUp) => (f?.overdue ? 0 : f?.today ? 1 : f ? 2 : 3);

export default function AllLeads({ open, status: startStatus, campaign: startCampaign }: { open?: string; status?: string; campaign?: string }) {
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

  // filters: filter id → what is picked in it (built-in ones and the client's own fields alike)
  const [picked, setPicked] = useState<Record<string, FilterValue>>({ ...(startStatus && { status: { in: [startStatus] } }), ...(startCampaign && { campaign: { in: [startCampaign] } }) });
  const cfg = useStatusConfig();
  const tabs = tabStatuses(cfg);
  const [tabsOpen, setTabsOpen] = useState(false);
  const tabsBtn = useRef<HTMLButtonElement>(null);
  const [sort, setSort] = useState<Sort>("newest");
  const { roles, members } = useTeam();
  /** the "More filters" popup, and the filter it opens on */
  const [more, setMore] = useState<{ at?: string } | null>(null);
  const lf = useLeadCols();
  const next = useFollowUps();
  const { view: openLeadView } = useLeadView();
  const peek = (r: Lead) => openLeadView(r, { onSaved: (st, det) => {
    setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, status: st, name: det?.name || x.name, activity: "Just now", activitySub: "Updated by you" } : x)));
    flash([r.id]); toast({ title: `${det?.name || r.name} updated`, sub: st === r.status ? "Details saved" : `Status → ${STATUSES.find((x) => x.id === st)?.name ?? st}` });
  } });
  const show = (id: string) => !lf.hidden.includes(id);
  // every column this person can have, in the saved order (agents have no "Assigned to")
  const colIds = columnOrder(lf).filter((id) => !(isAgent && id === "assigned"));
  const colField = (id: string) => lf.custom.find((c) => c.id === id);
  const colLabel = (id: string) => BUILTIN_COLUMNS.find((c) => c.id === id)?.label ?? colField(id)?.label ?? id;
  const shownCols = colIds.filter(show);
  const moveCol = (from: number, to: number) => saveColumnOrder(movedTo(colIds, from, to));
  const colSort = useDragSort(moveCol);
  const [colsOpen, setColsOpen] = useState(false);
  const colsBtn = useRef<HTMLButtonElement>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const scrollBox = useRef<HTMLDivElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);

  const [modal, setModal] = useState<M>((["assign-many", "transcript", "transfer"].includes(open ?? "") ? open : null) as M);
  const [active, setActive] = useState<Lead>(ALL_LEADS[0]);
  const [assignOne, setAssignOne] = useState<string | null>(open === "assign-one" ? "anita-rao" : null);
  const sel = useSelection(PRESELECT[open ?? ""] ?? []);
  const [selectAll, setSelectAll] = useState(false);
  const [emailLead, setEmailLead] = useState<string | null>(null);
  const [waLead, setWaLead] = useState<Lead | null>(null);
  const [adding, setAdding] = useState(false);

  const mine = useMemo(() => rows.filter((r) => !isAgent || r.owner === user?.name), [rows, isAgent, user?.name]);
  const owners = useMemo(() => [...new Set(rows.map((r) => r.owner).filter(Boolean))] as string[], [rows]);

  // every filter there is; the client's own fields bring theirs along
  const filters = useMemo(() => {
    const campaigns = [...CAMPAIGNS.map((c) => c.name), ...rows.map((r) => r.campaign.replace(/^→ /, "")), ...(startCampaign ? [startCampaign] : [])];
    const builtin = builtinFilters({ statuses: cfg.statuses, roles, members, owners, campaigns, next });
    return leadFilters(lf, isAgent).map((f) => { const own = f.field; return { ...f, ...(own ? { field: own, read: (r: Lead) => fieldValue(lf, r.id, own) } : builtin[f.id]) }; });
  }, [lf, isAgent, cfg, roles, members, owners, rows, next]); // eslint-disable-line react-hooks/exhaustive-deps
  // only fields that still exist and are switched on can filter
  const on = useMemo(() => filters.filter((f) => isOn(picked[f.id])), [filters, picked]);
  /** leads that pass the search and every filter (or every other filter, for the counts inside one) */
  const passing = (skip?: string) => {
    const use = on.filter((f) => f.id !== skip), t = q.toLowerCase().replace(/\s/g, "");
    return mine.filter((r) => use.every((f) => matchField(f.field, picked[f.id], f.read(r))) && (r.name + r.mobile + (LEAD_EMAILS[r.id] ?? "")).toLowerCase().replace(/\s/g, "").includes(t));
  };
  const visible = useMemo(() => sortRows(passing(), sort, next), [mine, on, picked, q, sort, next]); // eslint-disable-line react-hooks/exhaustive-deps

  const pageRows = visible.slice(page * pageSize, page * pageSize + pageSize);
  const setFilter = (id: string, v: FilterValue) => { setPicked({ ...picked, [id]: v }); setPage(0); };
  const clearFilters = () => { setPicked({}); setQ(""); setPage(0); };
  const statuses = picked.status?.in ?? [];
  // a status picked with its tab shows as that tab, not as an applied filter
  const onTab = statuses.length === 1 && tabs.some((x) => x.id === statuses[0]);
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
    // the filters can need a second line: the table gives them the room
    const ro = new ResizeObserver(fit);
    if (toolbar.current) ro.observe(toolbar.current);
    window.addEventListener("resize", fit);
    return () => { ro.disconnect(); window.removeEventListener("resize", fit); };
  }, [visible.length > 0]);
  // count per tab: demo totals, those of the picked campaigns, or with any other filter the leads that are really left
  const camps = picked.campaign?.in ?? [];
  const narrowed = !!q || on.some((f) => f.id !== "status" && f.id !== "campaign");
  const left = passing("status");
  const tabCount = (id: string) => {
    const real = (list: Lead[]) => list.filter((r) => id === "all" || r.status === id).length;
    if (narrowed || isAgent) return real(left);
    if (camps.length) return camps.reduce((sum, name) => { const c = CAMPAIGNS.find((x) => x.name === name); return sum + ((id === "all" ? c?.total : c?.counts[id]) ?? real(left.filter((r) => r.campaign.includes(name)))); }, 0);
    return id === "all" ? ALL_LEAD_COUNTS.all : ALL_LEAD_COUNTS[id] ?? real(rows);
  };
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
  const shownFilters = filters.map((f) => ({ ...f, value: picked[f.id] }));
  const topRow = topFilters(lf, isAgent).map((id) => shownFilters.find((f) => f.id === id)!);
  const applied = shownFilters.filter((f) => isOn(f.value) && !(f.id === "status" && onTab));
  // a filter that is on shows in its own button above the table, any other one as a chip
  const chips = applied.filter((f) => !topRow.includes(f));
  const clearButton = applied.length > 0 && <button type="button" className="fon-clear" onClick={() => { setPicked(onTab ? { status: picked.status } : {}); setPage(0); }}><FilterXIcon size={14} /> Clear filters</button>;
  const filtersOn = !!q || on.length > 0;
  const valuesOf = (id: string): LeadValues => { const { read } = filters.find((f) => f.id === id)!; return { all: mine.map(read), now: passing(id).map(read) }; };

  return (
    <Page title="All Leads" count={ALL_LEAD_COUNTS.all} actions={<>
      {!isAgent && <button className="btn sm" onClick={() => toast({ title: "Export started", sub: `${visible.length} leads in this view · download link in a minute` })}><DownloadIcon size={14} /> Export</button>}
      {!isAgent && <Link href="/import" className="btn sm"><UploadIcon size={14} /> Import</Link>}
      {!isAgent && <button className="btn sm" onClick={() => setModal("assign-count")}><UsersIcon size={14} /> Assign leads</button>}
      <button className="btn primary sm" onClick={() => setAdding(true)}><UserPlusIcon size={14} /> Add lead</button>
    </>}>

      {/* ── Filters, sort and columns: everything sits up here, the tabs row below only has tabs ── */}
      <div className="card lv-toolbar lv-bar" ref={toolbar}>
        <div className="lv-filters">
          <SearchBox value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder="Name, phone or email" />
          {topRow.map((f) => <FieldFilter key={f.id} field={f.field} value={f.value} onChange={(v) => setFilter(f.id, v)} values={() => valuesOf(f.id)} />)}
          <span className="fon-pair">
            <button className={`lv-morefilters ${applied.length ? "on" : ""}`} onClick={() => setMore({})} aria-haspopup="dialog" title="All filters in one place">
              <SlidersHorizontalIcon size={14} /> More filters{applied.length > 0 && <span className="lv-fn" title={`${applied.length} filter${applied.length === 1 ? "" : "s"} applied`}>{applied.length}</span>}
            </button>
            {!chips.length && clearButton}
          </span>
          <FilterChips list={chips} onOpen={(id) => setMore({ at: id })} onRemove={(id) => setFilter(id, {})} after={clearButton} />
        </div>
        <span className="lv-tools">
          <span className="lv-sortwrap"><Select label="Sort" value={sort} onChange={(v) => { setSort(v as Sort); setPage(0); }} options={(Object.keys(SORT_LABEL) as Sort[]).map((k) => ({ value: k, label: SORT_LABEL[k] }))} /></span>
          {!isAgent && <button ref={tabsBtn} className="lv-cols" onClick={() => setTabsOpen(!tabsOpen)} aria-expanded={tabsOpen} title="Choose and order the status tabs"><RowsIcon size={15} /><span className="lv-btxt">Tabs</span></button>}
          <button ref={colsBtn} className="lv-cols" onClick={() => setColsOpen(!colsOpen)} aria-expanded={colsOpen} title="Show or hide columns"><Columns3Icon size={15} /><span className="lv-btxt">Columns</span></button>
        </span>
        <Floating anchor={colsBtn} open={colsOpen} onClose={() => setColsOpen(false)} estHeight={460}>
          <div className="popover" style={{ right: 0, top: "100%", width: 290, maxHeight: 460, overflowY: "auto" }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <b className="small">Columns</b>
              {lf.order.length > 0 && <button className="lv-bulk-link xs" style={{ color: "var(--primary)" }} onClick={() => saveLeadCols({ order: [] })}>Reset order</button>}
            </div>
            <div className="xs muted" style={{ marginBottom: 8 }}>Tick the columns to show. Drag them, or use the arrows, to change the order. <b>Lead</b> and <b>Actions</b> are fixed.</div>
            <div className="lv-taborder">
              <div className="lv-to-row fixed"><LockIcon size={13} /> <span style={{ flex: 1 }}>Lead name</span><span className="xs muted">fixed</span></div>
              {colIds.map((id, i) => {
                const own = lf.custom.some((c) => c.id === id);
                return (
                  <div key={id} className={`lv-to-row ${colSort.dragging === i ? "drag" : ""}`} {...colSort.row(i)}>
                    <span className="oe-grip" {...colSort.handle(i)}><GripVerticalIcon size={13} /></span>
                    <input type="checkbox" className="cb" checked={show(id)} aria-label={`Show ${colLabel(id)}`} onChange={() => saveLeadCols({ hidden: show(id) ? [...lf.hidden, id] : lf.hidden.filter((x) => x !== id) })} />
                    <span style={{ flex: 1, minWidth: 0, opacity: show(id) ? 1 : 0.5 }}>{colLabel(id)}{own && <span className="lv-own">own</span>}</span>
                    <span className="row nowrap" style={{ gap: 2 }}>
                      <button className="lv-to-btn" aria-label={`Move ${colLabel(id)} left`} title="Move left" disabled={i === 0} onClick={() => moveCol(i, i - 1)}><ArrowUpIcon size={13} /></button>
                      <button className="lv-to-btn" aria-label={`Move ${colLabel(id)} right`} title="Move right" disabled={i === colIds.length - 1} onClick={() => moveCol(i, i + 1)}><ArrowDownIcon size={13} /></button>
                    </span>
                  </div>
                );
              })}
              <div className="lv-to-row fixed"><LockIcon size={13} /> <span style={{ flex: 1 }}>Actions</span><span className="xs muted">fixed</span></div>
            </div>
            <div className="xs muted" style={{ marginTop: 8 }}>{user?.role === "admin" ? <>Make your own fields in <Link className="link" href="/setup/fields">Customer Fields</Link>.</> : <>Your admin can add more fields in Customer Fields.</>}</div>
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
          {[{ id: "all", name: "All", color: "var(--primary)", n: tabCount("all") }, ...tabs.map((x) => ({ id: x.id, name: x.name, color: x.color, n: tabCount(x.id) }))].map((t) => {
            const on = t.id === "all" ? !statuses.length : statuses.length === 1 && statuses[0] === t.id;
            return (
              <button key={t.id} role="tab" aria-selected={on} className={`lv-tab ${on ? "on" : ""}`} style={{ ["--c" as string]: t.color }}
                onClick={() => { setFilter("status", t.id === "all" ? {} : { in: [t.id] }); scrollBox.current?.scrollTo({ top: 0 }); }}>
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
          <table className="tbl lv-table" style={{ ["--sn" as string]: isAgent ? "0px" : "44px", ["--sl1" as string]: isAgent ? "44px" : "88px" }}>
            <thead>
              <tr>
                {!isAgent && <th className="lv-sl0" style={{ width: 36 }}><input type="checkbox" className="cb" aria-label="Select all on this page" checked={pageRows.every((r) => sel.has(r.id))} onChange={(e) => sel.setAll(pageRows.map((r) => r.id), e.target.checked)} /></th>}
                <th className="lv-sn">#</th>
                <th className="lv-sl1">Lead</th>
                {shownCols.map((id) => <th key={id}>{colLabel(id)}</th>)}
                <th className="lv-sr" style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r, i) => {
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
                      <FollowUpButton lead={r} />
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
                        <td>
                        {r.owner ? (
                          <button className="lv-owner" onClick={() => setAssignOne(assignOne === r.id ? null : r.id)} title="Change"><Truncate text={r.owner} max={130} /> <ChevronDownIcon size={12} /></button>
                        ) : (
                          <button className="btn xs" style={{ borderStyle: "dashed", color: "var(--primary)" }} onClick={() => setAssignOne(r.id)}><PlusIcon size={13} /> Assign</button>
                        )}
                        {assignOne === r.id && <AssignOnePopover lead={r} onClose={() => setAssignOne(null)} onDone={(to) => doAssignOne(r, to)} />}
                      </td>
                      );
                    default: {
                      const f = colField(id);
                      const v = f ? fieldValue(lf, r.id, f) : "";
                      return <td className="small">{f && (v || isYesNo(f)) ? <FieldValue field={f} value={v} /> : <span className="faint">—</span>}</td>;
                    }
                  }
                };
                return (
                  <tr key={r.id} className={highlight.includes(r.id) ? "hl" : sel.has(r.id) ? "sel" : ""}>
                    {!isAgent && <td className="lv-sl0"><input type="checkbox" className="cb" aria-label={`Select ${r.name}`} checked={sel.has(r.id)} onChange={() => sel.toggle(r.id)} /></td>}
                    <td className="lv-sn">{page * pageSize + i + 1}</td>
                    <td className="lv-sl1">
                      <button type="button" className="b lv-name lv-namebtn" onClick={() => peek(r)} title="View lead"><Truncate text={r.name} max={190} /></button>
                    </td>
                    {shownCols.map((id) => <Fragment key={id}>{cell(id)}</Fragment>)}
                    <td className="lv-sr">
                      <div className="row nowrap" style={{ gap: 4, justifyContent: "flex-end" }}>
                        <button className="lv-icon wa" title="WhatsApp" aria-label="WhatsApp" onClick={() => setWaLead(r)}><WhatsAppIcon size={16} /></button>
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

      {more && <AllFilters filters={shownFilters} start={more.at} values={valuesOf} found={visible.length} agent={isAgent} admin={user?.role === "admin"} onChange={setFilter} onClear={() => { setPicked({}); setPage(0); }} onClose={() => setMore(null)} />}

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
      {waLead && <WhatsAppModal lead={waLead} onClose={() => setWaLead(null)} />}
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
