"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlarmClockIcon, AlertTriangleIcon, ArrowRightIcon, ArrowUpRightIcon, BookmarkIcon, CalendarClockIcon, ChevronDownIcon, CircleDotIcon, DownloadIcon, FilterXIcon,
  LayersIcon, PhoneIcon, SkipForwardIcon, SlidersHorizontalIcon, TrendingDownIcon, TrendingUpIcon, TrophyIcon, UserXIcon, XIcon,
} from "lucide-react";
import { Page, useUser } from "@/components/shell";
import { Avatar, Badge, Bar } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { StatusPill } from "@/components/status-fields";
import { UpdateLeadModal } from "@/components/update-lead-modal";
import { TrendChart, type Series } from "@/components/trend-chart";
import { WhatsAppIcon } from "@/components/icons";
import { useLeadView } from "@/components/lead-view";
import { AGENTS, ALL_LEADS, ALL_LEAD_COUNTS, BRANCHES, CAMPAIGNS, LEAD_EMAILS, SAMPLE_LEADS, type Lead } from "@/lib/data";
import { useImportedLeads } from "@/lib/imported-leads";
import { useFollowUps } from "@/lib/follow-ups";
import { lateText, platformOf, remarkOf } from "@/lib/lead-meta";
import { INDIAN_STATES, fieldValue, locationOf, useLeadCols } from "@/lib/lead-fields";
import { isFilled } from "@/lib/field-types";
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

const hash = (i: number) => ((i * 2654435761) >>> 0) % 100;
/** spread a period total across n points, with a weekday-heavy shape so the line looks real */
function spread(total: number, n: number, shape: number[], seed = 0): number[] {
  const w = Array.from({ length: n }, (_, i) => shape[(i + seed) % shape.length] * (0.82 + hash(i + seed) / 330));
  const sum = w.reduce((a, b) => a + b, 0) || 1;
  return w.map((x) => Math.round((total * x) / sum));
}
const MONTHS3 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEK_SHAPE = [1, 1.06, 1.02, 1.1, 1.04, 0.62, 0.34];
const HOUR_SHAPE = [0.55, 0.92, 1, 0.82, 0.68, 0.58];
// gentle rolling wave for the month line — clean, not a weekday sawtooth
const SOFT_SHAPE = [0.92, 1.0, 1.08, 1.12, 1.06, 0.98, 0.9, 0.88, 0.95, 1.04];

/** half-circle gauge with a gradient arc — the clean radial clients recognise from modern dashboards */
function Gauge({ pct, color }: { pct: number; color: string }) {
  const r = 54, cx = 64, cy = 64, circ = Math.PI * r;
  const p = Math.max(0, Math.min(100, pct)) / 100;
  const theta = Math.PI - p * Math.PI; // 180° → 0°
  const kx = cx + r * Math.cos(theta), ky = cy - r * Math.sin(theta);
  const gid = `gg-${color.replace("#", "")}`;
  return (
    <svg viewBox="0 0 128 78" className="db-gauge-svg" aria-hidden="true">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={color} stopOpacity="0.55" /><stop offset="1" stopColor={color} /></linearGradient></defs>
      <path d="M10 64 A54 54 0 0 1 118 64" fill="none" stroke="#eef1f6" strokeWidth="13" strokeLinecap="round" />
      <path d="M10 64 A54 54 0 0 1 118 64" fill="none" stroke={`url(#${gid})`} strokeWidth="13" strokeLinecap="round" strokeDasharray={`${(p * circ).toFixed(1)} ${circ.toFixed(1)}`} />
      <circle cx={kx} cy={ky} r="6" fill="#fff" stroke={color} strokeWidth="3" />
    </svg>
  );
}

/** vertical bars with the best day lit up — like the reference's weekday chart */
function Bars({ data, color }: { data: { label: string; n: number }[]; color: string }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  const best = data.reduce((b, x) => (x.n > b.n ? x : b), data[0]);
  return (
    <div className="db-bars">
      {data.map((d) => (
        <div key={d.label} className={`db-bar ${d === best ? "on" : ""}`}>
          <span className="db-bar-v">{d.n >= 1000 ? `${(d.n / 1000).toFixed(1)}k` : d.n}</span>
          <span className="db-bar-track"><span style={{ height: `${(d.n / max) * 100}%`, background: d === best ? color : "#e5e9f2" }} /></span>
          <span className="db-bar-l">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** interactive donut — hover a slice (or legend row) to pop it out and read its share in the middle */
function Donut({ data, total, grandTotal, hover, setHover }: {
  data: { st: { id: string; name: string; color: string }; n: number }[]; total: number; grandTotal: number; hover: number | null; setHover: (i: number | null) => void;
}) {
  const r = 42, C = 2 * Math.PI * r, cx = 60, cy = 60;
  let acc = 0;
  const arcs = data.map((d, i) => { const len = (d.n / Math.max(1, total)) * C; const a = { d, i, len, off: acc }; acc += len; return a; });
  const act = hover != null ? data[hover] : null;
  return (
    <div className="db-donut2">
      <svg viewBox="0 0 120 120" className="db-donut2-svg">
        {arcs.map((a) => (
          <circle key={a.d.st.id} cx={cx} cy={cy} r={r} fill="none" stroke={a.d.st.color}
            strokeWidth={hover === a.i ? 20 : 15} strokeDasharray={`${a.len.toFixed(2)} ${(C - a.len).toFixed(2)}`}
            strokeDashoffset={(-a.off).toFixed(2)} transform={`rotate(-90 ${cx} ${cy})`}
            opacity={hover == null || hover === a.i ? 1 : 0.32} className="db-donut2-seg"
            onMouseEnter={() => setHover(a.i)} onMouseLeave={() => setHover(null)} />
        ))}
      </svg>
      <div className="db-donut2-c">
        <b>{act ? `${Math.round((act.n / Math.max(1, total)) * 100)}%` : compact(grandTotal)}</b>
        <span className="xs muted">{act ? act.st.name : "leads"}</span>
      </div>
    </div>
  );
}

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
  const [metric, setMetric] = useState<"leads" | "calls" | "won">("leads");
  const [hoverSt, setHoverSt] = useState<number | null>(null);
  const NEXT = useFollowUps();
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
  const own = lf.custom.filter((c) => !c.off);
  const missingOf = (l: Lead) => [!LEAD_EMAILS[l.id] && "Email", !locationOf(lf, l.id).pincode && "Pincode", ...own.filter((c) => !isFilled(c, fieldValue(lf, l.id, c))).map((c) => c.label)].filter(Boolean) as string[];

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
  // biggest status first — the "top priority" clients want to see on top
  const donutSorted = [...donut].sort((a, b) => b.n - a.n);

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
    ...own.map((c) => ({ label: c.label, n: rows.filter((r) => !isFilled(c, fieldValue(lf, r.id, c))).length })),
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

  // leads / calls / won over the selected period (the chart clients ask for first)
  const callsTotal = Math.round(total * 1.25);
  // where the leads come from — the channel split clients actually want to see
  const srcTotal = Math.max(1, rows.length);
  const byChannel = ["Facebook", "Instagram", "Other"]
    .map((pl) => ({ label: pl, n: Math.round(total * rows.filter((r) => platformOf(r) === pl).length / srcTotal) }))
    .filter((c) => c.n > 0);
  const trend = useMemo(() => {
    const hourly = F.period === "today" || F.period === "yesterday";
    const yearly = F.period === "year";
    const n = hourly ? 6 : F.period === "week" ? 7 : yearly ? 12 : 30;
    const shape = hourly ? HOUR_SHAPE : F.period === "week" ? WEEK_SHAPE : SOFT_SHAPE;
    const labels = hourly ? ["9am", "11", "1pm", "3", "5pm", "7"]
      : F.period === "week" ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      : yearly ? MONTHS3
      : Array.from({ length: n }, (_, i) => `${i + 1}`);
    const totals = { leads: total, calls: callsTotal, won };
    const mk = (t: number, seed: number): Series["values"] => spread(t, n, yearly ? Array(12).fill(1) : shape, seed);
    return { labels, leads: mk(totals.leads, 0), calls: mk(totals.calls, 3), won: mk(totals.won, 5) };
  }, [fk, total, callsTotal, won]); // eslint-disable-line react-hooks/exhaustive-deps
  const METRICS: { id: "leads" | "calls" | "won"; label: string; color: string }[] = [
    { label: isAgent ? "My leads" : "Leads", id: "leads", color: "#4f46e5" },
    { label: "Calls", id: "calls", color: "#2563eb" },
    { label: hasWon ? "Won" : "Interested", id: "won", color: "#16a34a" },
  ];
  const trendColor = METRICS.find((m) => m.id === metric)!.color;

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

      <div className="db-stats">
        {kpis.map((k) => {
          const good = k.d != null && (k.lowGood ? k.d < 0 : k.d >= 0);
          return (
            <Link key={k.label} href={k.href} className={`db-stat ${k.warn ? "warn" : ""}`} style={{ ["--c" as string]: k.color }}>
              <div className="db-stat-top">
                <span className="db-stat-ico"><k.icon size={17} /></span>
                <ArrowUpRightIcon size={16} className="db-stat-go" />
              </div>
              <div className="db-stat-v">{k.text ?? inr(k.value)}</div>
              <div className="db-stat-l">{k.label}</div>
              <div className="db-stat-f">
                {k.d != null
                  ? <><span className={`db-pill ${good ? "up" : "down"}`}>{k.d >= 0 ? <TrendingUpIcon size={11} /> : <TrendingDownIcon size={11} />}{Math.abs(k.d).toFixed(1)}%</span><span className="xs muted">vs {period.prev}</span></>
                  : <span className="xs muted">{k.sub}</span>}
              </div>
            </Link>
          );
        })}
      </div>

      {/* gauge · leads over time · calls by day — the three charts clients expect up top */}
      <div className="db-charts3">
        <section className="db-box">
          <header><h3>Completion rate</h3><span className="xs muted">work completed</span></header>
          <div className="db-box-b db-gauge-wrap">
            <div className="db-gauge">
              <Gauge pct={pct} color="#4f46e5" />
              <div className="db-gauge-c"><b>{pct}%</b><span className="xs muted">completed</span></div>
            </div>
            <div className="db-gauge-foot">
              <span><b>{compact(callsTotal)}</b><span className="xs muted">calls</span></span>
              <span><b>{inr(dueToday)}</b><span className="xs muted">due today</span></span>
              <span><b>{inr(worked)}</b><span className="xs muted">completed</span></span>
            </div>
          </div>
        </section>
        <section className="db-box db-areabox">
          <header>
            <h3>{METRICS.find((m) => m.id === metric)!.label} over time</h3>
            <span className="db-box-r"><span className="seg db-trend-seg">{METRICS.map((m) => <button key={m.id} className={metric === m.id ? "on" : ""} onClick={() => setMetric(m.id)}>{m.label}</button>)}</span></span>
          </header>
          <div className="db-box-b">
            <TrendChart labels={trend.labels} series={[{ label: METRICS.find((m) => m.id === metric)!.label, color: trendColor, values: trend[metric] }]} />
          </div>
        </section>
        <section className="db-box">
          <header><h3>Leads by platform</h3><span className="xs muted">{periodLabel}</span></header>
          <div className="db-box-b"><Bars data={byChannel} color="#4f46e5" /></div>
        </section>
      </div>

      {/* charts in priority order: where leads stand · funnel · action, then supporting charts */}
      <div className="db-row3">
        <Box title="Status share" right={<Link href="/leads" className="link xs">All leads →</Link>}>
          <div className="db-donut-wrap">
            <Donut data={donutSorted} total={donutTotal} grandTotal={total} hover={hoverSt} setHover={setHoverSt} />
            <div className="db-donut-legend">
              {donutSorted.slice(0, 8).map((x, i) => (
                <Link key={x.st.id} href={`/leads?status=${x.st.id}`} className={hoverSt != null && hoverSt !== i ? "dim" : ""} onMouseEnter={() => setHoverSt(i)} onMouseLeave={() => setHoverSt(null)}>
                  <i style={{ background: x.st.color }} /><span>{x.st.name}</span><b>{Math.round((x.n / donutTotal) * 100)}%</b>
                </Link>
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
