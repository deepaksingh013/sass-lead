"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlarmClockIcon, AlertTriangleIcon, ArrowRightIcon, BookmarkIcon, CalendarClockIcon, ChevronDownIcon, CircleDotIcon, DownloadIcon, FilterXIcon,
  LayersIcon, MessageCircleIcon, PhoneIcon, SkipForwardIcon, SlidersHorizontalIcon, TrendingDownIcon, TrendingUpIcon, TrophyIcon, UserXIcon, XIcon,
} from "lucide-react";
import { Page, useUser } from "@/components/shell";
import { Avatar, Badge, Bar } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { StatusPill } from "@/components/status-fields";
import { UpdateLeadModal } from "@/components/update-lead-modal";
import { useLeadView } from "@/components/lead-view";
import { AGENTS, ALL_LEADS, ALL_LEAD_COUNTS, BRANCHES, CAMPAIGNS, LEAD_EMAILS, SAMPLE_LEADS, type Lead } from "@/lib/data";
import { useImportedLeads } from "@/lib/imported-leads";
import { NEXT, lateText, platformOf, remarkOf } from "@/lib/lead-meta";
import { INDIAN_STATES, locationOf, useLeadCols } from "@/lib/lead-fields";
import { useStatusConfig, type StatusDef } from "@/lib/status-config";

const PERIODS = [
  { value: "today", label: "Today", f: 0.025, prev: "yesterday" }, { value: "yesterday", label: "Yesterday", f: 0.025, prev: "day before" }, { value: "week", label: "This week", f: 0.22, prev: "last week" },
  { value: "month", label: "This month", f: 1, prev: "last month" }, { value: "lastmonth", label: "Last month", f: 0.95, prev: "month before" }, { value: "year", label: "This year", f: 9.5, prev: "last year" },
  { value: "custom", label: "Custom range", f: 0.5, prev: "same days before" },
];
const TEAMS = [{ value: "Amit V.", label: "Team Amit" }, { value: "Neha J.", label: "Team Neha" }, { value: "Vikram S.", label: "Team Vikram" }];
const BRANCH_TOTAL = BRANCHES.reduce((a, b) => a + Number(b.open.replace(/,/g, "")), 0);
const CALLS_TO_CONFIRM = [
  { name: "Anita Rao", meta: "0:00 · 4:05 PM", ai: "Ringing", tone: "gray" as const },
  { name: "Nikhil Bose", meta: "1:55 · 3:58 PM", ai: "Call Back", tone: "amber" as const },
  { name: "Vivek Arora", meta: "4:21 · 3:47 PM", ai: "Interested", tone: "green" as const },
];
// calls per hour today (demo) and how many picked up
const SLOTS = ["9 – 11 AM", "11 AM – 1 PM", "1 – 3 PM", "3 – 5 PM", "5 – 7 PM", "7 – 9 PM"];
const HOUR_CALLS = [38, 66, 82, 74, 41, 58, 77, 86, 92, 70, 44, 21];
const HOUR_PICK = [41, 52, 58, 49, 36, 47, 55, 63, 66, 59, 48, 33];

/** every dashboard filter; "any" / "" = not filtered */
type Filters = {
  period: string; from: string; to: string; branch: string; team: string; agent: string; campaign: string; status: string;
  platform: string; source: string; state: string; follow: string; recording: string; details: string; assigned: string;
};
const NONE: Filters = { period: "month", from: "", to: "", branch: "any", team: "any", agent: "any", campaign: "any", status: "any", platform: "any", source: "any", state: "any", follow: "any", recording: "any", details: "any", assigned: "any" };
const VIEW_KEY = "lp_dashboard_view_v1";
const any = (o: { value: string; label: string }[], anyLabel = "All") => [{ value: "any", label: anyLabel }, ...o];
const opts = (list: string[]) => list.map((x) => ({ value: x, label: x }));
const inr = (n: number) => n.toLocaleString("en-IN");
/** steady demo "change vs last period" for a tile */
const deltaOf = (key: string) => { const h = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 400; return (h - 120) / 10; };

const compact = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(1)}L` : n >= 10000 ? `${(n / 1000).toFixed(1)}k` : n.toLocaleString("en-IN"));

/** one dashboard box: same header height everywhere so boxes line up */
function Box({ title, right, children, flex }: { title: string; right?: React.ReactNode; children: React.ReactNode; flex?: boolean }) {
  return (
    <section className={`db-box ${flex ? "flex" : ""}`}>
      <header><h3>{title}</h3>{right && <span className="db-box-r">{right}</span>}</header>
      <div className="db-box-b">{children}</div>
    </section>
  );
}

export default function Dashboard() {
  const toast = useToast();
  const user = useUser();
  const isAgent = user?.role === "agent";
  const { statuses } = useStatusConfig();
  const lf = useLeadCols();
  const imported = useImportedLeads();
  const { view } = useLeadView();
  const [F, setF] = useState<Filters>(NONE);
  // open with the view saved by "Save view"
  useEffect(() => { try { const v = localStorage.getItem(VIEW_KEY); if (v) setF({ ...NONE, ...JSON.parse(v) }); } catch { /* ignore */ } }, []);
  const [more, setMore] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const [updating, setUpdating] = useState<Lead | null>(null);
  const [skip, setSkip] = useState(0);
  const set = (patch: Partial<Filters>) => setF((f) => ({ ...f, ...patch }));

  // agents only ever see their own leads
  const all = useMemo(() => [...imported, ...ALL_LEADS, ...SAMPLE_LEADS].filter((l) => !isAgent || l.owner === user?.name), [imported, isAgent, user?.name]);
  const everyone = useMemo(() => [...imported, ...ALL_LEADS, ...SAMPLE_LEADS], [imported]);
  const active = statuses.filter((s) => s.active);
  const teamAgents = F.team === "any" ? null : AGENTS.filter((a) => a.team === F.team).map((a) => a.name);
  const agentList = AGENTS.filter((a) => !teamAgents || teamAgents.includes(a.name)).map((a) => a.name);
  const sourceOf = (id: string) => (id.startsWith("imp-") ? "Import" : id.startsWith("lead-") ? "Added by hand" : "Meta lead form");
  const missingOf = (l: Lead) => [!LEAD_EMAILS[l.id] && "Email", !locationOf(lf, l.id).pincode && "Pincode", ...lf.custom.filter((c) => !lf.extra[l.id]?.[c.id]).map((c) => c.label)].filter(Boolean) as string[];

  // the leads that match every filter except period / branch (those scale the big totals)
  const rows = all.filter((r) => {
    const nx = NEXT[r.id];
    return (!teamAgents || (r.owner && teamAgents.includes(r.owner)))
      && (F.agent === "any" || r.owner === F.agent)
      && (F.campaign === "any" || r.campaign.includes(F.campaign))
      && (F.status === "any" || r.status === F.status)
      && (F.platform === "any" || platformOf(r) === F.platform)
      && (F.source === "any" || sourceOf(r.id) === F.source)
      && (F.state === "any" || locationOf(lf, r.id).state === F.state)
      && (F.follow === "any" || (F.follow === "overdue" ? !!nx?.overdue : F.follow === "today" ? !!nx?.today : F.follow === "upcoming" ? !!nx && !nx.overdue && !nx.today : !nx))
      && (F.recording === "any" || (F.recording === "yes") === r.recordings > 0)
      && (F.details === "any" || (F.details === "missing") === missingOf(r).length > 0)
      && (F.assigned === "any" || (F.assigned === "yes") === !!r.owner);
  });
  const period = PERIODS.find((p) => p.value === F.period) ?? PERIODS[3];
  const bf = F.branch === "any" ? 1 : Number(BRANCHES.find((b) => b.name === F.branch)?.open.replace(/,/g, "") ?? 0) / BRANCH_TOTAL;
  const scale = (n: number) => Math.round(n * period.f * bf);
  const share = everyone.length ? rows.length / everyone.length : 0;

  // every count follows the client's own statuses (Setup → Call Statuses)
  const countOf = (id: string) => {
    const base = everyone.filter((r) => r.status === id).length;
    const here = rows.filter((r) => r.status === id).length;
    return scale(ALL_LEAD_COUNTS[id] != null && base ? (ALL_LEAD_COUNTS[id] * here) / base : here * 40);
  };
  // same total as All Leads (48,210), narrowed by the filters
  const total = F.status !== "any" ? countOf(F.status) : scale(ALL_LEAD_COUNTS.all * share);
  const typeCount = (types: StatusDef["type"][]) => active.filter((s) => types.includes(s.type)).reduce((a, s) => a + countOf(s.id), 0);
  const hasWon = active.some((s) => s.type === "Closed – won");
  const won = hasWon ? typeCount(["Closed – won"]) : countOf("interested");
  const newName = statuses.find((s) => s.id === "new")?.name ?? "New";

  // today's work (not scaled: real leads you can open)
  const open = rows.filter((l) => !done.includes(l.id));
  const overdueList = open.filter((l) => NEXT[l.id]?.overdue).sort((a, b) => NEXT[a.id].ts - NEXT[b.id].ts);
  const todayList = open.filter((l) => NEXT[l.id]?.today).sort((a, b) => NEXT[a.id].ts - NEXT[b.id].ts);
  const freshList = open.filter((l) => l.status === "new");
  const queue = [...overdueList, ...todayList, ...freshList];
  const current = queue.length ? queue[skip % queue.length] : null;
  const overdue = Math.round(overdueList.length * bf);
  const dueToday = Math.round(todayList.length * bf);
  const unassigned = Math.round(rows.filter((r) => !r.owner).length * bf);
  const agents = AGENTS.filter((a) => (!teamAgents || teamAgents.includes(a.name)) && (F.agent === "any" || a.name === F.agent));
  const ranked = [...agents].sort((a, b) => b.converted - a.converted);

  // today's progress
  const goal = isAgent ? 40 : F.agent !== "any" ? 40 : Math.max(40, agents.length * 40);
  const worked = Math.min(goal, done.length + Math.round(goal * 0.45));
  const pct = Math.round((worked / goal) * 100);
  const callsToday = isAgent ? 52 + done.length : Math.round(agents.reduce((a, x) => a + x.calls, 0) / 12) + done.length;
  const connected = isAgent ? 61 : 58;

  // funnel: every lead → spoke to them → interested / following up → won
  const notReached = countOf("new") + countOf("notconnected");
  const funnel = [
    { label: "All leads", n: total, c: "#4f46e5" },
    { label: "Spoke to them", n: Math.max(0, total - notReached), c: "#2563eb" },
    { label: "Following up", n: typeCount(["Follow-up"]), c: "#0d9488" },
    { label: hasWon ? "Won" : "Interested", n: won, c: "#16a34a" },
  ];


  // leads per campaign, biggest first (click one to filter)
  const campAll = CAMPAIGNS.filter((c) => c.total > 0).map((c) => ({ id: c.id, name: c.name, leads: Math.round(c.total * period.f * bf * (isAgent ? 0.15 : 1)), won: c.counts.interested ?? 0, total: c.total })).sort((x, y) => y.leads - x.leads);
  // top 4-5 by leads; the rest are added up into one "Other" row so the box never overflows
  const campTop = campAll.slice(0, campAll.length > 5 ? 4 : 5);
  const campRest = campAll.slice(campTop.length);
  const campRows = [
    ...campTop.map((c) => ({ ...c, pct: Math.round((c.won / c.total) * 100), other: false })),
    ...(campRest.length ? [{ id: "other", name: `Other ${campRest.length} campaigns`, leads: campRest.reduce((a, c) => a + c.leads, 0), pct: Math.round((campRest.reduce((a, c) => a + c.won, 0) / Math.max(1, campRest.reduce((a, c) => a + c.total, 0))) * 100), other: true, won: 0, total: 0 }] : []),
  ];
  const campMax = Math.max(1, ...campRows.map((c) => c.leads));

  // status share for the donut (the client's own statuses)
  const donut = active.map((st) => ({ st, n: countOf(st.id) })).filter((x) => x.n > 0);
  const donutTotal = Math.max(1, donut.reduce((a, x) => a + x.n, 0));
  let acc = 0;
  const donutBg = `conic-gradient(${donut.map((x) => { const a = acc; acc += (x.n / donutTotal) * 100; return `${x.st.color} ${a}% ${acc}%`; }).join(", ") || "#e2e8f0 0 100%"})`;

  // calls by hour: best time to call
  const hf = isAgent ? 0.14 : Math.max(0.05, agents.length / AGENTS.length) * bf;
  // 2-hour slots: out of every 100 calls, how many picked up (weighted by calls made)
  const slots = SLOTS.map((label, i) => {
    const c = HOUR_CALLS[i * 2] + HOUR_CALLS[i * 2 + 1];
    const picked = HOUR_CALLS[i * 2] * HOUR_PICK[i * 2] + HOUR_CALLS[i * 2 + 1] * HOUR_PICK[i * 2 + 1];
    return { label, pct: Math.round(picked / c), calls: Math.round(c * hf * 10) };
  });
  const bestSlot = slots.reduce((b, x) => (x.pct > b.pct ? x : b), slots[0]);
  const worstSlot = slots.reduce((b, x) => (x.pct < b.pct ? x : b), slots[0]);

  // follow-ups: overdue + next 7 days
  const fuOf = (id: string) => { const f = NEXT[id]; return !f ? null : f.overdue ? "overdue" : f.today ? "today" : f.tomorrow ? "tomorrow" : f.day <= 27 ? "week" : "later"; };
  const fuRows = [
    { id: "overdue", l: "Overdue", hint: "missed, call first", c: "#dc2626" },
    { id: "today", l: "Today", hint: "still to call", c: "#2563eb" },
    { id: "tomorrow", l: "Tomorrow", hint: "plan ahead", c: "#7c3aed" },
    { id: "week", l: "This week", hint: "next 7 days", c: "#0d9488" },
    { id: "later", l: "Later", hint: "after this week", c: "#64748b" },
  ].map((x) => ({ ...x, n: rows.filter((r) => fuOf(r.id) === x.id).length }));
  const fuMax = Math.max(1, ...fuRows.map((d) => d.n));

  // agents: calls and won side by side
  const agMax = Math.max(1, ...ranked.map((a) => a.totalCalls));

  // which details are missing on leads: fixed fields + the client's own
  const missing = [
    { label: "Email", n: rows.filter((r) => !LEAD_EMAILS[r.id]).length },
    { label: "Pincode", n: rows.filter((r) => !locationOf(lf, r.id).pincode).length },
    { label: "State", n: rows.filter((r) => !locationOf(lf, r.id).state).length },
    ...lf.custom.map((c) => ({ label: c.label, n: rows.filter((r) => !lf.extra[r.id]?.[c.id]).length })),
  ];

  // labels for the active filters (shown as chips you can remove)
  const nm = (v: string, list: { value: string; label: string }[]) => list.find((x) => x.value === v)?.label ?? v;
  const chips = ([
    ["branch", "Branch", F.branch], ["team", "Team", F.team !== "any" ? nm(F.team, TEAMS) : "any"], ["agent", "Agent", F.agent], ["campaign", "Campaign", F.campaign],
    ["status", "Status", F.status !== "any" ? statuses.find((x) => x.id === F.status)?.name ?? F.status : "any"], ["platform", "Platform", F.platform], ["source", "Source", F.source],
    ["state", "State", F.state], ["follow", "Follow-up", F.follow], ["recording", "Recording", F.recording === "yes" ? "has recording" : F.recording === "no" ? "no recording" : "any"],
    ["details", "Details", F.details === "missing" ? "something missing" : F.details === "complete" ? "all filled" : "any"], ["assigned", "Assigned", F.assigned === "yes" ? "assigned" : F.assigned === "no" ? "nobody" : "any"],
  ] as [keyof Filters, string, string][]).filter(([, , v]) => v !== "any");
  const moreCount = (["platform", "source", "state", "follow", "recording", "details", "assigned"] as (keyof Filters)[]).filter((k) => F[k] !== "any").length;
  const periodLabel = F.period === "custom" ? `${F.from || "…"} – ${F.to || "today"}` : period.label;
  const leadsLink = F.status !== "any" ? `/leads?status=${F.status}` : "/leads";
  const fk = JSON.stringify(F);

  const kpis: { label: string; value: number; text?: string; icon: typeof LayersIcon; color: string; href: string; d?: number; sub?: string; warn?: boolean; lowGood?: boolean }[] = [
    { label: isAgent ? "My leads" : "Total leads", value: total, icon: LayersIcon, color: "#4f46e5", href: leadsLink, d: deltaOf("t" + fk) },
    { label: newName, value: countOf("new"), icon: CircleDotIcon, color: statuses.find((s) => s.id === "new")?.color ?? "#2563eb", href: "/leads?status=new", d: deltaOf("n" + fk), sub: "not called yet" },
    { label: "Due today", value: dueToday, icon: CalendarClockIcon, color: "#2563eb", href: "/follow-ups", sub: `${pct}% of today's work done` },
    { label: "Overdue", value: overdue, icon: AlarmClockIcon, color: "#dc2626", href: "/overdue", warn: overdue > 0, d: deltaOf("o" + fk), lowGood: true },
    isAgent
      ? { label: "Calls today", value: callsToday, icon: PhoneIcon, color: "#7c3aed", href: "/calls", sub: `${connected}% picked up` }
      : { label: "Unassigned", value: unassigned, icon: UserXIcon, color: "#a16207", href: "/leads/reassign", d: deltaOf("u" + fk), lowGood: true },
    { label: hasWon ? "Won" : "Interested", value: won, icon: TrophyIcon, color: "#16a34a", href: "/leads?status=interested", d: deltaOf("w" + fk), sub: total ? `${((won / total) * 100).toFixed(1)}% of leads` : "" },
  ];

  return (
    <Page title="Dashboard" actions={<button className="btn sm" onClick={() => toast({ title: "Dashboard exported", sub: "dashboard.xlsx downloaded" })}><DownloadIcon size={14} /> Export</button>}>
      <div className="card lv-toolbar">
        <div className="lv-filters">
          <Select label="Period" value={F.period} onChange={(v) => set({ period: v })} options={PERIODS.map(({ value, label }) => ({ value, label }))} />
          {F.period === "custom" && (
            <span className="lv-range">
              <input type="date" aria-label="From" value={F.from} onChange={(e) => set({ from: e.target.value })} />
              <span className="muted">–</span>
              <input type="date" aria-label="To" value={F.to} onChange={(e) => set({ to: e.target.value })} />
            </span>
          )}
          {!isAgent && <Select label="Branch" value={F.branch} onChange={(v) => set({ branch: v })} options={any(opts(BRANCHES.map((b) => b.name)))} />}
          {!isAgent && <Select label="Team" value={F.team} onChange={(v) => set({ team: v, agent: "any" })} options={any(TEAMS)} />}
          {!isAgent && <Select label="Agent" value={F.agent} onChange={(v) => set({ agent: v })} options={any(opts(agentList), "Everyone")} />}
          <Select label="Campaign" value={F.campaign} onChange={(v) => set({ campaign: v })} options={any(opts(CAMPAIGNS.map((c) => c.name)))} />
          <Select label="Status" value={F.status} onChange={(v) => set({ status: v })} options={any(active.map((x) => ({ value: x.id, label: x.name, dot: x.color })))} />
          <button className={`lv-morefilters ${more ? "open" : ""} ${moreCount ? "on" : ""}`} onClick={() => setMore(!more)} aria-expanded={more}>
            <SlidersHorizontalIcon size={14} /> More{moreCount > 0 && <span className="lv-more-n">{moreCount}</span>}<ChevronDownIcon size={14} className="lv-mf-chev" />
          </button>
          {(chips.length > 0 || F.period !== "month") && <button className="lv-clear" title="Clear all filters" aria-label="Clear all filters" onClick={() => setF(NONE)}><FilterXIcon size={15} /></button>}
          <span className="lv-tools">
            <button className="lv-cols" title="Open this dashboard with these filters next time" onClick={() => { localStorage.setItem(VIEW_KEY, JSON.stringify(F)); toast({ title: "Saved as your default view", sub: "The dashboard opens with these filters" }); }}><BookmarkIcon size={14} /><span className="lv-btxt">Save view</span></button>
          </span>
        </div>
        {more && (
          <div className="lv-filters lv-filters-more">
            <Select label="Platform" value={F.platform} onChange={(v) => set({ platform: v })} options={any(opts(["Facebook", "Instagram", "Other"]))} />
            <Select label="Lead source" value={F.source} onChange={(v) => set({ source: v })} options={any(opts(["Meta lead form", "Import", "Added by hand"]))} />
            <Select label="State" value={F.state} onChange={(v) => set({ state: v })} options={any(opts(INDIAN_STATES))} />
            <Select label="Follow-up" value={F.follow} onChange={(v) => set({ follow: v })} options={any([{ value: "overdue", label: "Overdue" }, { value: "today", label: "Due today" }, { value: "upcoming", label: "Upcoming" }, { value: "none", label: "No follow-up" }], "Any")} />
            <Select label="Recording" value={F.recording} onChange={(v) => set({ recording: v })} options={any([{ value: "yes", label: "Has recording" }, { value: "no", label: "No recording" }], "Any")} />
            <Select label="Details" value={F.details} onChange={(v) => set({ details: v })} options={any([{ value: "missing", label: "Something missing" }, { value: "complete", label: "All filled" }], "Any")} />
            {!isAgent && <Select label="Assigned" value={F.assigned} onChange={(v) => set({ assigned: v })} options={any([{ value: "yes", label: "Assigned" }, { value: "no", label: "Nobody" }], "Any")} />}
          </div>
        )}
        {chips.length > 0 && (
          <div className="lv-active">
            <span className="xs muted">Showing {periodLabel.toLowerCase()} ·</span>
            {chips.map(([k, l, v]) => <span key={k} className="lv-tag">{l}: {v}<button aria-label={`Remove ${l}`} onClick={() => set({ [k]: "any", ...(k === "team" ? { agent: "any" } : {}) } as Partial<Filters>)}><XIcon size={12} /></button></span>)}
            <button className="link xs" onClick={() => setF({ ...NONE, period: F.period, from: F.from, to: F.to })}>Clear all</button>
          </div>
        )}
      </div>

      {rows.length === 0 && <div className="im-warn"><AlertTriangleIcon size={15} /> No leads match these filters. Remove a filter to see numbers again.</div>}

      <div className="db-kpis">
        {kpis.map((k) => {
          const good = k.d != null && (k.lowGood ? k.d < 0 : k.d >= 0);
          return (
            <Link key={k.label} href={k.href} className={`db-kpi ${k.warn ? "warn" : ""}`} style={{ ["--c" as string]: k.color }}>
              <span className="db-kpi-ico"><k.icon size={16} /></span>
              <span className="db-kpi-v">{k.text ?? inr(k.value)}</span>
              <span className="db-kpi-l">{k.label}</span>
              <span className="db-kpi-f">
                {k.d != null ? <span className={`db-delta ${good ? "up" : "down"}`}>{k.d >= 0 ? <TrendingUpIcon size={12} /> : <TrendingDownIcon size={12} />}{Math.abs(k.d).toFixed(1)}%</span> : null}
                <span className="xs muted">{k.d != null ? `vs ${period.prev}` : k.sub}</span>
              </span>
            </Link>
          );
        })}
      </div>

      {/* charts: two rows of three, all the same size */}
      <div className="db-row3">
        <Box title="Leads by campaign" right={F.campaign !== "any" ? <button className="link xs" onClick={() => set({ campaign: "any" })}>Show all</button> : <Link href="/campaigns" className="link xs">All {campAll.length} campaigns →</Link>}>
          <div className="db-camps">
            {campRows.map((c) => c.other ? (
              <Link key={c.id} href="/campaigns" className="db-cbar other" title="See every campaign">
                <span className="db-cbar-n">{c.name}</span>
                <span className="db-cbar-t"><span style={{ width: `${(c.leads / campMax) * 100}%` }} /></span>
                <b>{compact(c.leads)}</b><span className="db-cbar-p">{c.pct}%</span>
              </Link>
            ) : (
              <button key={c.id} className={`db-cbar ${F.campaign === c.name ? "on" : ""}`} onClick={() => set({ campaign: F.campaign === c.name ? "any" : c.name })} title={`${c.name}: ${inr(c.leads)} leads, ${c.pct}% interested · click to see only this campaign`}>
                <span className="db-cbar-n">{c.name}</span>
                <span className="db-cbar-t"><span style={{ width: `${(c.leads / campMax) * 100}%` }} /></span>
                <b>{compact(c.leads)}</b><span className="db-cbar-p">{c.pct}%</span>
              </button>
            ))}
            {campRows.length === 0 && <div className="small muted">No campaign has leads yet.</div>}
          </div>
          {campRows.length > 0 && <div className="db-cbar-foot xs muted"><span>Campaign</span><span className="ml-auto">Leads</span><span style={{ width: 32, textAlign: "right" }}>Int.</span></div>}
        </Box>
        <Box title="Status share" right={<Link href="/leads" className="link xs">All leads →</Link>}>
          <div className="db-donut-wrap">
            <div className="db-donut" style={{ background: donutBg }}><div><b>{compact(total)}</b><span>leads</span></div></div>
            <div className="db-donut-legend">
              {donut.slice(0, 7).map((x) => (
                <Link key={x.st.id} href={`/leads?status=${x.st.id}`}><i style={{ background: x.st.color }} /><span>{x.st.name}</span><b>{Math.round((x.n / donutTotal) * 100)}%</b></Link>
              ))}
            </div>
          </div>
        </Box>
        <Box title="Lead funnel" right={<span className="xs muted">{periodLabel}</span>}>
          <div className="db-funnel-list">
            {funnel.map((f, i) => (
              <div key={f.label} className="db-funnel">
                <div className="db-funnel-h"><span>{f.label}</span><b>{inr(f.n)}</b><em>{i > 0 && total ? `${Math.round((f.n / total) * 100)}%` : ""}</em></div>
                <span className="db-status-bar"><span style={{ width: `${total ? Math.max(2, (f.n / total) * 100) : 0}%`, background: f.c }} /></span>
              </div>
            ))}
          </div>
        </Box>

        <Box title="Follow-ups" right={<span className="xs muted">{inr(fuRows.reduce((t, x) => t + x.n, 0))} planned</span>}>
          <div className="db-slots">
            {fuRows.map((x) => (
              <Link key={x.id} href={x.id === "overdue" ? "/overdue" : `/follow-ups?b=${x.id}`} className={`db-slot db-fu-row ${x.id === "overdue" && x.n ? "late" : ""}`} title={`${x.l}: ${x.n} follow-ups · click to open`}>
                <span className="db-slot-l"><i style={{ background: x.c }} />{x.l}</span>
                <span className="db-slot-t"><span style={{ width: `${(x.n / fuMax) * 100}%`, background: x.c }} /></span>
                <b>{x.n}</b>
                <ArrowRightIcon size={13} className="db-fu-go" />
              </Link>
            ))}
          </div>
        </Box>
        <Box title="Best time to call" right={<span className="xs muted">out of 100 calls, how many picked up</span>}>
          <div className="db-slots">
            {slots.map((x) => {
              const tag = x === bestSlot ? "best" : x === worstSlot ? "worst" : "";
              return (
                <div key={x.label} className={`db-slot ${tag}`} title={`${x.label}: ${inr(x.calls)} calls made, ${x.pct} of every 100 picked up`}>
                  <span className="db-slot-l">{x.label}</span>
                  <span className="db-slot-t"><span style={{ width: `${x.pct}%` }} /></span>
                  <b>{x.pct}</b>
                  <span className="db-slot-tag">{tag === "best" ? "Best" : tag === "worst" ? "Avoid" : ""}</span>
                </div>
              );
            })}
          </div>
        </Box>
        {isAgent ? (
          <Box title="My week" right={<span className="xs muted">calls per day</span>}>
            <div className="db-trend">
              {[46, 58, 39, 61, 55, 0, 52].map((n, i) => (
                <div key={i} className="db-trend-col"><span className="db-trend-n">{n || "off"}</span><span className="db-trend-bar blue" style={{ height: `${(n / 61) * 100}%` }} /><span className="db-trend-d">{["M", "T", "W", "T", "F", "S", "S"][i]}</span></div>
              ))}
            </div>
          </Box>
        ) : (
          <Box title="Agents: calls vs won" right={<span className="db-legend"><i style={{ background: "#93c5fd" }} />Calls<i style={{ background: "#16a34a" }} />Won</span>}>
            <div className="db-aglist">
              {ranked.slice(0, 6).map((a) => (
                <div key={a.name} className="db-agbar">
                  <span className="db-agbar-n">{a.short}</span>
                  <span className="db-agbar-track">
                    <span className="calls" style={{ width: `${(a.totalCalls / agMax) * 100}%` }} />
                    <span className="won" style={{ width: `${(a.converted / agMax) * 800}%` }} />
                  </span>
                  <span className="db-agbar-v">{compact(scale(a.totalCalls))} · <b className="green">{scale(a.converted)}</b></span>
                </div>
              ))}
              {ranked.length === 0 && <div className="small muted">No agents match these filters.</div>}
            </div>
          </Box>
        )}
      </div>

      {/* today's work + what needs action */}
      <div className="db-row2">
        <Box title="Today's work" right={<Link href="/follow-ups" className="link xs">All follow-ups →</Link>} flex>
          {current ? (
            <div className="db-next">
              <Avatar name={current.name} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row nowrap" style={{ gap: 8 }}><span className="xs muted">Next:</span><button className="b lv-namebtn" onClick={() => view(current)}>{current.name}</button><StatusPill id={current.status} />
                  {NEXT[current.id]?.overdue && <Badge tone="red">{lateText(NEXT[current.id].lateHrs)} late</Badge>}</div>
                <div className="xs muted db-ellip" style={{ marginTop: 2 }}>{remarkOf(current)} · {current.campaign}</div>
              </div>
              <button className="btn sm" onClick={() => setSkip(skip + 1)} title="Skip"><SkipForwardIcon size={14} /></button>
              <Link href="/whatsapp" className="btn sm" title="WhatsApp"><MessageCircleIcon size={14} /></Link>
              <button className="btn primary sm" onClick={() => setUpdating(current)}>Update</button>
            </div>
          ) : <div className="small muted">Nothing left in the queue. Great work!</div>}
          <table className="tbl db-fu">
            <tbody>
              {[...overdueList, ...todayList].slice(0, 5).map((l) => {
                const n = NEXT[l.id];
                return (
                  <tr key={l.id}>
                    <td className={n.overdue ? "red b nowrap" : "b nowrap"} style={{ width: 92 }}>{n.overdue ? `${lateText(n.lateHrs)} late` : n.when.split(", ")[1]}</td>
                    <td className="nowrap"><button className="b lv-namebtn" onClick={() => view(l)}>{l.name}</button></td>
                    {!isAgent && <td className="small muted nowrap">{l.owner ?? "Unassigned"}</td>}
                    <td><StatusPill id={l.status} /></td>
                    <td className="small muted db-fu-note">{remarkOf(l)}</td>
                    <td style={{ textAlign: "right" }}><button className="btn sm" onClick={() => setUpdating(l)}>Update</button></td>
                  </tr>
                );
              })}
              {[...overdueList, ...todayList].length === 0 && <tr><td className="small muted">No follow-ups left today.</td></tr>}
            </tbody>
          </table>
        </Box>
        <Box title="Needs your action" flex>
          {([
            [overdue, "Overdue follow-ups", "/overdue", "red"],
            [dueToday, "Follow-ups due today", "/follow-ups", "blue"],
            ...(isAgent ? [] : [[unassigned, "Leads with nobody assigned", "/leads/reassign", "amber"]]),
            [countOf("new"), `“${newName}” leads not called yet`, "/leads?status=new", "amber"],
            [CALLS_TO_CONFIRM.length, "Calls to confirm", "/calls", "violet"],
            [missing.reduce((m, x) => Math.max(m, x.n), 0), "Leads with details missing", "/leads", "gray"],
          ] as [number, string, string, "red" | "blue" | "amber" | "violet" | "gray"][]).map(([n, t, href, tone]) => (
            <Link href={href} className="db-act" key={t}><Badge tone={tone}>{inr(n)}</Badge><span>{t}</span><ArrowRightIcon size={14} /></Link>
          ))}
        </Box>
      </div>

      {!isAgent && (
        <Box title="Team performance" right={<Link href="/reports" className="link xs">Full report →</Link>}>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th style={{ width: 40 }}>#</th><th>Agent</th><th>Team lead</th><th>Assigned</th><th>Calls</th><th>Won</th><th>Overdue</th><th>First call</th><th style={{ width: 160 }}>Target</th></tr></thead>
              <tbody>
                {ranked.length === 0 && <tr><td colSpan={9} className="small muted">No agents match these filters.</td></tr>}
                {ranked.map((a, i) => (
                  <tr key={a.name}>
                    <td>{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</td>
                    <td className="b">{a.name}</td><td>{a.team}</td><td>{inr(Math.round(scale(a.assigned) * (F.campaign === "any" ? 1 : 0.3)))}</td><td>{inr(Math.round(scale(a.totalCalls) * (F.campaign === "any" ? 1 : 0.3)))}</td><td className="green b">{Math.round(scale(a.converted) * (F.campaign === "any" ? 1 : 0.3))}</td>
                    <td className={a.overdue > 4 ? "red b" : ""}>{a.overdue}</td>
                    <td>{a.overdue > 10 ? <Badge tone="red">{a.firstCall}</Badge> : a.firstCall}</td>
                    <td><div className="row nowrap"><Bar pct={a.target} color={a.target > 70 ? "#16a34a" : a.target > 50 ? "#f59e0b" : "#ef4444"} /><span className="small">{a.target}%</span></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Box>
      )}

      {updating && (
        <UpdateLeadModal lead={updating} campaign={updating.campaign} onClose={() => setUpdating(null)} onSave={() => {
          setDone([...done, updating.id]); toast({ title: `${updating.name} updated`, sub: "Next lead is ready" }); setUpdating(null);
        }} />
      )}
    </Page>
  );
}
