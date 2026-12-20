"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, Note } from "@/components/ui";
import { Chips, ToggleRow, useSelection, useToast } from "@/components/interactive";
import type { Tone } from "@/lib/data";
import { ChevronDownIcon } from "lucide-react";
import { NoResults, SearchBox, matches } from "@/components/search";
import { Select } from "@/components/select";

const LEADS: { id: string; name: string; status: string; tone: Tone; why: string; owner: string; branch: string; touched: string }[] = [
  { id: "1", name: "Irfan Ali", status: "Not Interested", tone: "red", why: "Budget mismatch", owner: "Rohit Nair", branch: "Mumbai", touched: "45 days ago" },
  { id: "2", name: "Shreya M.", status: "Not Reachable", tone: "gray", why: "6 attempts", owner: "Rohit Nair", branch: "Mumbai", touched: "12 days ago" },
  { id: "3", name: "Kavya N.", status: "Call Back", tone: "amber", why: "Overdue 5 days", owner: "Arjun Das", branch: "Mumbai", touched: "5 days ago" },
  { id: "4", name: "Pooja Shah", status: "Booked", tone: "teal", why: "A-1204", owner: "Priya Sharma", branch: "Mumbai", touched: "3 days ago" },
  { id: "5", name: "Tarun M.", status: "Lost to competitor", tone: "red", why: "Bought Lodha", owner: "Fatima Khan", branch: "Thane", touched: "90 days ago" },
  { id: "6", name: "Harish Patil", status: "Interested", tone: "green", why: "Owner leaving", owner: "Arjun Das", branch: "Mumbai", touched: "2 days ago" },
  { id: "7", name: "Meera Joshi", status: "Site Visit Fixed", tone: "blue", why: "Sat 11 AM", owner: "Sneha Iyer", branch: "Pune", touched: "Today" },
];

export default function Reassign() {
  const sel = useSelection(["1", "2", "3", "5", "6"]);
  const toast = useToast();
  const [mode, setMode] = useState("reopen");
  const [q, setQ] = useState("");
  const [history, setHistory] = useState([
    { when: "12 Oct", ft: "Unassigned → Rohit Nair", branch: "Mumbai", status: "New", by: "Auto rule" },
  ]);
  const submit = () => {
    setHistory([{ when: "Today", ft: "Rohit Nair → Karan Mehta", branch: "Mumbai", status: "Not Interested → New (re-opened)", by: "Amit V. (TL)" }, ...history]);
    toast({ title: `${sel.size} leads re-assigned to Karan Mehta`, sub: "Closed leads re-opened as New · history & recordings kept", actions: [{ label: "Undo", light: true }] });
    sel.clear();
  };
  return (
    <Page title="Re-assign Leads" crumb="Acme Realty / Leads / Re-assign">
      <div className="row">
        <SearchBox value={q} onChange={setQ} placeholder="Search lead, owner or reason" width={300} />
        <button className="btn">Branch: All <ChevronDownIcon size={14} /></button><button className="btn">Status: Any (incl. closed) <ChevronDownIcon size={14} /></button><button className="btn">Owner: Any <ChevronDownIcon size={14} /></button><button className="btn">Last touched: &gt; 7 days <ChevronDownIcon size={14} /></button>
        <span className="muted small ml-auto">Re-assign is allowed from every status — you decide the new status</span>
      </div>
      <div className="grid main-side" style={{ gridTemplateColumns: "minmax(0,1fr) 430px" }}>
        <div className="col">
          <Card title="Leads" sub={`${sel.size} selected`} flush right={<span className="link small">Re-assign selected →</span>}>
            <table className="tbl mt8">
              <thead><tr><th /><th>Lead</th><th>Status now</th><th>Why</th><th>Owner</th><th>Branch</th><th>Last touched</th></tr></thead>
              <tbody>
                {LEADS.filter((l) => matches(q, ...Object.values(l).filter((v) => typeof v === "string") as string[])).map((l) => (
                  <tr key={l.id} className={sel.has(l.id) ? "sel" : ""}>
                    <td><input type="checkbox" className="cb" checked={sel.has(l.id)} onChange={() => sel.toggle(l.id)} /></td>
                    <td className="b">{l.name}</td><td><Badge tone={l.tone}>{l.status}</Badge></td><td>{l.why}</td><td>{l.owner}</td><td>{l.branch}</td><td>{l.touched}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card title="Re-assign history of Irfan Ali" flush>
            <table className="tbl mt8">
              <thead><tr><th>When</th><th>From → To</th><th>Branch</th><th>Status</th><th>By</th></tr></thead>
              <tbody>{history.map((h, i) => <tr key={i}><td>{h.when}</td><td>{h.ft}</td><td>{h.branch}</td><td>{h.status}</td><td>{h.by}</td></tr>)}</tbody>
            </table>
          </Card>
        </div>
        <Card title={`Re-assign ${sel.size} leads`} style={{ borderColor: "#2b59ff" }}>
          <div className="col" style={{ gap: 12 }}>
            <div className="field"><label>Assign to</label><Select options={["Karan Mehta (Mumbai \u00b7 Team Amit V.)", "Priya Sharma (Mumbai \u00b7 Team Amit V.)", "Fatima Khan (Mumbai \u00b7 Team Amit V.)"]} /></div>
            <Chips options={["One person", "Other branch", "Unassigned pool"]} value="One person" />
            <b className="small">What happens to status?</b>
            {[["keep", "Keep current status", "Call Back stays Call Back"], ["reopen", "Re-open closed leads as: New ▾", "Not Interested / Lost → New · open leads keep status"], ["one", "Set all to one status ▾", "e.g. Retry – Fresh Call"]].map(([k, t, s]) => (
              <button key={k} className="card" onClick={() => setMode(k)} style={{ padding: 12, textAlign: "left", cursor: "pointer", borderColor: mode === k ? "#2b59ff" : undefined }}>
                <b className="small">{t}</b><div className="xs muted">{s}</div>
              </button>
            ))}
            <div>
              <ToggleRow on>Keep follow-ups, history, recordings &amp; transcripts</ToggleRow>
              <ToggleRow on>Give new owner the last call summary</ToggleRow>
              <ToggleRow on>Notify old owner</ToggleRow>
              <ToggleRow>Reset attempts</ToggleRow>
            </div>
            <div className="field"><label>Reason</label><input className="input" defaultValue="Second try with senior agent" /></div>
            <Note>Booked leads need a manager. Your role allows re-assigning closed leads (setting: &quot;Re-assign closed leads&quot;).</Note>
            <div className="row between"><button className="btn" onClick={sel.clear}>Cancel</button><button className="btn primary" disabled={!sel.size} onClick={submit}>Re-assign {sel.size} leads</button></div>
          </div>
        </Card>
      </div>
    </Page>
  );
}
