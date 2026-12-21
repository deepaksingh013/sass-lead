"use client";

import { useState } from "react";
import { AlarmClockIcon, CalendarClockIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon, FilterXIcon, ListIcon, MailIcon, PhoneCallIcon, UsersIcon, type LucideIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Avatar, Card, HBars } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { AGENTS, CAMPAIGNS } from "@/lib/data";
import { BUILTIN_COLUMNS, useLeadCols } from "@/lib/lead-fields";
import { useStatusConfig } from "@/lib/status-config";

const DAYS: [string, number][] = [["Mon", 1210], ["Tue", 1342], ["Wed", 1188], ["Thu", 1405], ["Fri", 1381], ["Sat", 980], ["Sun", 420]];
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

export default function Reports() {
  const toast = useToast();
  const { statuses } = useStatusConfig();
  const lf = useLeadCols();
  // page filters
  const [period, setPeriod] = useState("7d");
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
  const s = (n: number) => Math.round(n * f);
  const ef = (sts.length ? sts.length / Math.max(1, statuses.filter((x) => x.active).length) : 1) * (follow === "any" ? 1 : 0.2) * (rec === "any" ? 1 : 0.5) * (miss === "any" ? 1 : 0.35);
  const rows = kind === "agents" ? (agent === "All" ? AGENTS.length : 1) : Math.max(0, Math.round(k.base * f * ef));
  const pageFiltered = period !== "7d" || branch !== "All" || team !== "All" || agent !== "All" || campaign !== "All" || platform !== "All";
  const clearPage = () => { setPeriod("7d"); setFrom(""); setTo(""); setBranch("All"); setTeam("All"); setAgent("All"); setCampaign("All"); setPlatform("All"); };
  const picked = cols.filter((c) => !off.includes(c));
  const max = Math.max(...DAYS.map((d) => d[1]));
  const periodLabel = period === "custom" ? `${from || "…"} to ${to || "today"}` : PERIODS.find((p) => p.value === period)!.label;

  const doExport = () => {
    const name = `${kind}_${period}.${format}`;
    setRecent([{ name, when: "Just now", rows }, ...recent].slice(0, 5));
    toast({ title: `Export ready · ${rows.toLocaleString("en-IN")} rows`, sub: `${name} · ${picked.length} columns · downloaded` });
  };

  return (
    <Page title="Reports" crumb="Acme Realty / Insights / Reports">
      {/* page filters: apply to numbers, charts and the export */}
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

      <div className="db-kpis">
        {([["Leads", 9840 * 5, "#4f46e5"], ["Calls", 7926 * 5, "#2563eb"], ["Connected", 4836 * 5, "#0d9488"], ["Interested", 1204 * 5, "#16a34a"], ["Follow-ups done", 3120 * 5, "#7c3aed"], ["Overdue", 38 * 5, "#dc2626"]] as const).map(([l, v, c]) => (
          <div key={l} className="db-kpi" style={{ ["--c" as string]: c }}><span className="db-kpi-v" style={{ gridColumn: "1 / -1", color: c }}>{s(v).toLocaleString("en-IN")}</span><span className="db-kpi-l" style={{ gridColumn: "1 / -1" }}>{l}</span></div>
        ))}
      </div>

      {/* export builder */}
      <Card title={<span className="row" style={{ gap: 6 }}><DownloadIcon size={16} /> Export a report</span>} sub={`${periodLabel} · uses the filters above`}>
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
            <div className="xs muted" style={{ marginBottom: 10 }}>{k.label} · {periodLabel}</div>
            <div className="seg" style={{ width: "100%" }}>
              {FORMATS.map((x) => <button key={x.id} className={format === x.id ? "on" : ""} style={{ flex: 1 }} onClick={() => setFormat(x.id)}>{x.label}</button>)}
            </div>
            <button className="btn primary mt12" style={{ width: "100%", justifyContent: "center", padding: "10px" }} disabled={!rows || !picked.length} onClick={doExport}><DownloadIcon size={15} /> Download</button>
            <button className="btn sm mt8" style={{ width: "100%", justifyContent: "center" }} disabled={!rows} onClick={() => toast({ title: "Report sent to your email", sub: `${k.label} · ${rows.toLocaleString("en-IN")} rows` })}><MailIcon size={14} /> Email it to me</button>
            <button className="btn sm mt8" style={{ width: "100%", justifyContent: "center" }} onClick={() => toast({ title: "Scheduled", sub: `${k.label} report every Monday 9 AM · emailed to admins` })}><AlarmClockIcon size={14} /> Every Monday</button>
          </div>
        </div>

        <div className="rp-recent">
          <span className="xs muted b">Recent exports</span>
          {recent.map((r, i) => (
            <div key={r.name + i} className="row small" style={{ gap: 8 }}><FileSpreadsheetIcon size={14} color="var(--green)" /><span>{r.name}</span><span className="xs muted">{r.rows.toLocaleString("en-IN")} rows · {r.when}</span><button className="link xs ml-auto" onClick={() => toast({ title: `${r.name} downloaded` })}>Download</button></div>
          ))}
        </div>
      </Card>

      <div className="grid g2">
        <Card title="Calls per day">
          <div className="vbars">{DAYS.map(([d, v]) => <div key={d}><em>{s(v * 5)}</em><span className="b" style={{ height: `${(v / max) * 100}%` }} />{d}</div>)}</div>
        </Card>
        <Card title="Leads by status" sub="your own statuses">
          <HBars suffix="" rows={statuses.filter((x) => x.active).map((x, i) => [x.name, s([8120, 4400, 2100, 9870, 6240, 900, 7980, 300][i % 8])] as [string, number])} />
        </Card>
      </div>
      <Card title="Agent leaderboard">
        <table className="tbl">
          <thead><tr><th>#</th><th>Agent</th><th>Calls</th><th>Talk %</th><th>Won</th><th>First call</th><th>Overdue</th></tr></thead>
          <tbody>{[...AGENTS].filter((a) => agent === "All" || a.name === agent).sort((a, b) => b.converted - a.converted).map((a, i) => <tr key={a.name}><td>{i + 1}</td><td><div className="row nowrap"><Avatar name={a.name} size="sm" />{a.name}</div></td><td>{s(a.totalCalls * 5)}</td><td>{a.talk}%</td><td>{s(a.converted * 5)}</td><td>{a.firstCall}</td><td>{a.overdue}</td></tr>)}</tbody>
        </table>
      </Card>
    </Page>
  );
}
