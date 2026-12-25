"use client";

import { useState } from "react";
import { AlarmClockIcon, CalendarClockIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon, FilterXIcon, ListIcon, MailIcon, PhoneCallIcon, UsersIcon, ZapIcon, type LucideIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Card } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { AGENTS, CAMPAIGNS } from "@/lib/data";
import { BUILTIN_COLUMNS, useLeadCols } from "@/lib/lead-fields";
import { useStatusConfig } from "@/lib/status-config";

const PERIODS = [
  { value: "today", label: "Today", f: 0.03 }, { value: "yesterday", label: "Yesterday", f: 0.03 }, { value: "7d", label: "Last 7 days", f: 0.2 },
  { value: "month", label: "This month", f: 0.6 }, { value: "lastmonth", label: "Last month", f: 1 }, { value: "custom", label: "Custom range", f: 0.4 },
];
type Kind = "leads" | "calls" | "followups" | "agents";
const KINDS: { id: Kind; label: string; sub: string; icon: LucideIcon; base: number; cols: string[] }[] = [
  { id: "leads", label: "Leads", sub: "every lead with its details", icon: ListIcon, base: 48210, cols: [] },
  { id: "calls", label: "Calls & recordings", sub: "each call, duration, recording link", icon: PhoneCallIcon, base: 61200, cols: ["Lead", "Mobile", "Agent", "Date & time", "Duration", "Outcome", "Recording link", "Transcript"] },
  { id: "followups", label: "Follow-ups", sub: "due, done and missed", icon: CalendarClockIcon, base: 9800, cols: ["Lead", "Mobile", "Agent", "Due on", "Done on", "Late by", "Status", "Note"] },
  { id: "agents", label: "Agent performance", sub: "one row per person", icon: UsersIcon, base: 8, cols: ["Agent", "Team lead", "Leads", "Calls", "Talk time", "Interested", "Won", "Overdue", "First call time"] },
];
const FORMATS = [{ id: "xlsx", label: "Excel", icon: FileSpreadsheetIcon }, { id: "csv", label: "CSV", icon: FileTextIcon }, { id: "pdf", label: "PDF", icon: FileTextIcon }] as const;
// one-click common exports every client needs
type Quick = { label: string; sub: string; kind: Kind; period?: string; status?: string[]; follow?: string; rec?: string };
const QUICK: Quick[] = [
  { label: "This month's leads", sub: "all leads added this month", kind: "leads", period: "month" },
  { label: "Interested leads", sub: "ready to follow up", kind: "leads", status: ["interested"] },
  { label: "Overdue follow-ups", sub: "missed, need a call", kind: "followups", follow: "overdue" },
  { label: "Calls with recording", sub: "audio + transcript links", kind: "calls", rec: "yes" },
  { label: "Agent performance", sub: "one row per telecaller", kind: "agents", period: "month" },
];

export default function Reports() {
  const toast = useToast();
  const { statuses } = useStatusConfig();
  const lf = useLeadCols();
  // page filters
  const [period, setPeriod] = useState("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [branch, setBranch] = useState("All");
  const [team, setTeam] = useState("All");
  const [agent, setAgent] = useState("All");
  const [campaign, setCampaign] = useState("All");
  const [platform, setPlatform] = useState("All");
  // export
  const [kind, setKind] = useState<Kind>("leads");
  const [sts, setSts] = useState<string[]>([]);
  const [follow, setFollow] = useState("any");
  const [rec, setRec] = useState("any");
  const [miss, setMiss] = useState("any");
  const [format, setFormat] = useState<(typeof FORMATS)[number]["id"]>("xlsx");
  const leadCols = ["Name", ...BUILTIN_COLUMNS.map((c) => c.label), ...lf.custom.map((c) => c.label)];
  const k = KINDS.find((x) => x.id === kind)!;
  const cols = kind === "leads" ? leadCols : k.cols;
  const [off, setOff] = useState<string[]>([]);
  const [recent, setRecent] = useState([
    { name: "leads_last_month.xlsx", when: "Yesterday, 6:10 PM", rows: 4402 },
    { name: "calls_week_49.csv", when: "15 Dec, 9:00 AM", rows: 7926 },
  ]);

  const pf = PERIODS.find((p) => p.value === period)!.f;
  const f = pf * (branch === "All" ? 1 : 0.5) * (team === "All" ? 1 : 0.34) * (agent === "All" ? 1 : 0.14) * (campaign === "All" ? 1 : 0.3) * (platform === "All" ? 1 : 0.55);
  const ef = (sts.length ? sts.length / Math.max(1, statuses.filter((x) => x.active).length) : 1) * (follow === "any" ? 1 : 0.2) * (rec === "any" ? 1 : 0.5) * (miss === "any" ? 1 : 0.35);
  const rows = kind === "agents" ? (agent === "All" ? AGENTS.length : 1) : Math.max(0, Math.round(k.base * f * ef));
  const pageFiltered = period !== "month" || branch !== "All" || team !== "All" || agent !== "All" || campaign !== "All" || platform !== "All";
  const clearPage = () => { setPeriod("month"); setFrom(""); setTo(""); setBranch("All"); setTeam("All"); setAgent("All"); setCampaign("All"); setPlatform("All"); };
  const clearExport = () => { setSts([]); setFollow("any"); setRec("any"); setMiss("any"); setOff([]); };
  const picked = cols.filter((c) => !off.includes(c));
  const periodLabel = period === "custom" ? `${from || "…"} to ${to || "today"}` : PERIODS.find((p) => p.value === period)!.label;

  const applyQuick = (q: Quick) => {
    setKind(q.kind); setOff([]);
    setSts(q.status ?? []); setFollow(q.follow ?? "any"); setRec(q.rec ?? "any"); setMiss("any");
    if (q.period) setPeriod(q.period);
    toast({ title: q.label, sub: "Ready below — pick columns & download" });
  };

  const doExport = () => {
    const name = `${kind}_${period}.${format}`;
    setRecent([{ name, when: "Just now", rows }, ...recent].slice(0, 5));
    toast({ title: `Export ready · ${rows.toLocaleString("en-IN")} rows`, sub: `${name} · ${picked.length} columns · downloaded` });
  };

  return (
    <Page title="Reports" crumb="Acme Realty / Export data">
      {/* page filters: apply to the row count and the export */}
      <div className="card lv-toolbar">
        <div className="lv-filters">
          <Select label="Period" value={period} onChange={setPeriod} options={PERIODS.map(({ value, label }) => ({ value, label }))} />
          {period === "custom" && (
            <span className="lv-range">
              <input type="date" aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} />
              <span className="muted">–</span>
              <input type="date" aria-label="To" value={to} onChange={(e) => setTo(e.target.value)} />
            </span>
          )}
          <Select label="Branch" value={branch} onChange={setBranch} options={["All", "Mumbai – Andheri", "Pune – Baner", "Thane"]} />
          <Select label="Team" value={team} onChange={setTeam} options={["All", "Team Amit", "Team Neha", "Team Vikram"]} />
          <Select label="Agent" value={agent} onChange={setAgent} options={["All", ...AGENTS.map((a) => a.name)]} />
          <Select label="Campaign" value={campaign} onChange={setCampaign} options={["All", ...CAMPAIGNS.map((c) => c.name)]} />
          <Select label="Platform" value={platform} onChange={setPlatform} options={["All", "Facebook", "Instagram", "Other"]} />
          {pageFiltered && <button className="lv-clear" title="Clear filters" aria-label="Clear filters" onClick={clearPage}><FilterXIcon size={15} /></button>}
        </div>
      </div>

      {/* one-click common exports */}
      <div className="rp-quick">
        <span className="rp-quick-l"><ZapIcon size={14} /> Quick export</span>
        {QUICK.map((q) => (
          <button key={q.label} className="rp-qbtn" onClick={() => applyQuick(q)}>
            <b className="small">{q.label}</b>
            <span className="xs muted">{q.sub}</span>
          </button>
        ))}
      </div>

      {/* export builder */}
      <Card title={<span className="row" style={{ gap: 6 }}><DownloadIcon size={16} /> Build an export</span>} sub={`${periodLabel} · uses the filters above`}>
        <div className="rp-kinds">
          {KINDS.map((x) => (
            <button key={x.id} className={`rp-kind ${kind === x.id ? "on" : ""}`} onClick={() => { setKind(x.id); setOff([]); }}>
              <x.icon size={18} /><span><b className="small">{x.label}</b><span className="xs muted" style={{ display: "block" }}>{x.sub}</span></span>
            </button>
          ))}
        </div>

        <div className="rp-grid">
          <div className="col" style={{ gap: 12 }}>
            {kind !== "agents" && (
              <div className="tr-filter">
                <span className="tr-flabel">Status</span>
                <div className="row" style={{ gap: 6 }}>
                  <button className={`chip ${!sts.length ? "on" : ""}`} onClick={() => setSts([])}>All</button>
                  {statuses.filter((x) => x.active).map((x) => <button key={x.id} className={`chip ${sts.includes(x.id) ? "on" : ""}`} onClick={() => setSts(sts.includes(x.id) ? sts.filter((y) => y !== x.id) : [...sts, x.id])}><span className="dot" style={{ background: x.color }} /> {x.name}</button>)}
                </div>
              </div>
            )}
            {kind !== "agents" && (
              <div className="tr-filter">
                <span className="tr-flabel">More</span>
                <div className="row" style={{ gap: 8 }}>
                  <Select label="Follow-up" value={follow} onChange={setFollow} options={[{ value: "any", label: "Any" }, { value: "overdue", label: "Overdue" }, { value: "today", label: "Due today" }, { value: "none", label: "No follow-up" }]} />
                  <Select label="Recording" value={rec} onChange={setRec} options={[{ value: "any", label: "Any" }, { value: "yes", label: "Has recording" }, { value: "no", label: "No recording" }]} />
                  {kind === "leads" && <Select label="Details" value={miss} onChange={setMiss} options={[{ value: "any", label: "Any" }, { value: "missing", label: "Something missing" }, { value: "complete", label: "All filled" }]} />}
                </div>
              </div>
            )}
            <div className="tr-filter">
              <span className="tr-flabel">Columns <span className="xs muted" style={{ fontWeight: 400, display: "block" }}>{picked.length} of {cols.length}</span></span>
              <div>
                <div className="row xs" style={{ gap: 10, marginBottom: 6 }}><button className="link" onClick={() => setOff([])}>Select all</button><button className="link" onClick={() => setOff(cols.slice(1))}>Only {cols[0]}</button></div>
                <div className="rp-cols">
                  {cols.map((c) => <label key={c} className="lv-colopt"><input type="checkbox" className="cb" checked={!off.includes(c)} onChange={() => setOff(off.includes(c) ? off.filter((x) => x !== c) : [...off, c])} /> {c}</label>)}
                </div>
              </div>
            </div>
          </div>

          <div className="rp-side">
            <div className="xs muted">Rows in this export</div>
            <div className="rp-rows">{rows.toLocaleString("en-IN")}</div>
            <div className="xs muted" style={{ marginBottom: 10 }}>{k.label} · {picked.length} columns · {periodLabel}</div>
            <div className="seg" style={{ width: "100%" }}>
              {FORMATS.map((x) => <button key={x.id} className={format === x.id ? "on" : ""} style={{ flex: 1 }} onClick={() => setFormat(x.id)}>{x.label}</button>)}
            </div>
            <button className="btn primary mt12" style={{ width: "100%", justifyContent: "center", padding: "10px" }} disabled={!rows || !picked.length} onClick={doExport}><DownloadIcon size={15} /> Download</button>
            <button className="btn sm mt8" style={{ width: "100%", justifyContent: "center" }} disabled={!rows} onClick={() => toast({ title: "Report sent to your email", sub: `${k.label} · ${rows.toLocaleString("en-IN")} rows` })}><MailIcon size={14} /> Email it to me</button>
            <button className="btn sm mt8" style={{ width: "100%", justifyContent: "center" }} onClick={() => toast({ title: "Scheduled", sub: `${k.label} report every Monday 9 AM · emailed to admins` })}><AlarmClockIcon size={14} /> Every Monday</button>
            <button className="link xs mt8" style={{ width: "100%", textAlign: "center" }} onClick={clearExport}>Reset columns & filters</button>
          </div>
        </div>

        <div className="rp-recent">
          <span className="xs muted b">Recent exports</span>
          {recent.map((r, i) => (
            <div key={r.name + i} className="row small" style={{ gap: 8 }}><FileSpreadsheetIcon size={14} color="var(--green)" /><span>{r.name}</span><span className="xs muted">{r.rows.toLocaleString("en-IN")} rows · {r.when}</span><button className="link xs ml-auto" onClick={() => toast({ title: `${r.name} downloaded` })}>Download</button></div>
          ))}
        </div>
      </Card>
    </Page>
  );
}
