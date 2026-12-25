"use client";

import { useEffect, useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, Stat } from "@/components/ui";
import { Modal, useToast } from "@/components/interactive";
import { BRANCHES } from "@/lib/data";
import { PlusIcon } from "lucide-react";
import { NoResults, SearchBox, matches } from "@/components/search";
import { Select } from "@/components/select";
import { Pagination } from "@/components/pagination";

export default function Branches() {
  const toast = useToast();
  const [rows, setRows] = useState(BRANCHES);
  const [q, setQ] = useState("");
  const shown = rows.filter((b) => matches(q, b.name, b.code, b.head));
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(0), [q]);
  const paged = shown.slice(page * pageSize, (page + 1) * pageSize);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Nagpur");
  return (
    <Page title="Branches" crumb="Acme Realty / Team / Branches" actions={<button className="btn primary sm" onClick={() => setOpen(true)}><PlusIcon size={14} /> Add branch</button>}>
      <div className="grid g5">
        <Stat label="Branches" value={rows.length} />
        <Stat label="Users" value="74" hint="6 heads · 12 TLs · 56 agents" />
        <Stat label="Open leads" value="48,210" />
        <Stat label="Calls today" value="1,381" hintTone="green" hint="+8% vs yesterday" />
        <Stat label="Overdue follow-ups" value="38" variant="warn" />
      </div>
      <div className="list-tools"><SearchBox value={q} onChange={setQ} placeholder="Search branch, code or branch head" /></div>
      <div className="card flush">
        <div className="tbl-wrap tbl-scroll">
        <table className="tbl">
          <thead><tr><th className="lv-sn">#</th><th>Branch</th><th>Branch head</th><th>Heads · TLs · Agents</th><th>Open leads</th><th>Calls today</th><th>Conversion</th><th>Overdue</th><th>Sarvam key</th><th /></tr></thead>
          <tbody>{shown.length === 0 && <NoResults q={q} onClear={() => setQ("")} colSpan={10} />}{paged.map((b, i) => (
            <tr key={b.name}>
              <td className="lv-sn">{page * pageSize + i + 1}</td>
              <td><b>{b.name}</b><div className="sub">{b.code}</div></td><td>{b.head}</td><td>{b.team}</td><td>{b.open}</td><td>{b.calls}</td><td>{b.conv}</td>
              <td><Badge tone={b.overdue > 10 ? "red" : b.overdue > 5 ? "amber" : "green"}>{b.overdue}</Badge></td>
              <td><Badge tone={b.key === "Own key" ? "violet" : "gray"}>{b.key}</Badge></td>
              <td><button className="btn xs" onClick={() => toast({ title: `Switched to ${b.name}`, sub: "All pages now filtered to this branch" })}>Open</button></td>
            </tr>
          ))}</tbody>
        </table>
        </div>
        {shown.length > 0 && <Pagination sticky={false} page={page} pageSize={pageSize} total={shown.length} onPage={setPage} onPageSize={setPageSize} />}
      </div>
      <div className="grid g2">
        <Card title="Branch rules"><div className="kv"><span>Agents see</span><span>Only own branch</span></div><div className="kv"><span>Cross-branch transfer</span><span>Needs Regional Manager approval</span></div><div className="kv"><span>Lead routing</span><span>By city → nearest branch</span></div><div className="kv"><span>Reports</span><span>Company + per branch</span></div></Card>
        <Card title="Regions"><div className="kv"><span>West</span><span>Mumbai, Thane, Pune · Sunita Rao</span></div><div className="kv"><span>South</span><span>Bengaluru, Hyderabad · Kavitha R.</span></div></Card>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Add branch" size="sm" footer={<><button className="btn" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary" onClick={() => { setRows([...rows, { name, code: "NEW · West region", head: "—", team: "0 · 0 · 0", open: "0", calls: 0, conv: "—", overdue: 0, key: "Company key" }]); setOpen(false); toast({ title: `Branch “${name}” added`, sub: "Invite a branch head next" }); }}>Add branch</button></>}>
        <div className="col" style={{ gap: 10 }}>
          <div className="field"><label>Branch name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="field"><label>Region</label><Select options={["West", "South"]} /></div>
          <div className="field"><label>Branch head</label><Select options={["Invite later", "Sunita Rao"]} /></div>
          <div className="field"><label>Sarvam key</label><Select options={["Use company key", "Own key"]} /></div>
        </div>
      </Modal>
    </Page>
  );
}
