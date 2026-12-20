"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card } from "@/components/ui";
import { Chips, Drawer, ToggleRow, useToast } from "@/components/interactive";
import { CLIENTS, healthTone } from "@/lib/data";
import { PlusIcon } from "lucide-react";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";

type C = (typeof CLIENTS)[number];

export function ClientsView({ startOpen }: { startOpen: boolean }) {
  const toast = useToast();
  const [rows, setRows] = useState<C[]>(CLIENTS);
  const [edit, setEdit] = useState<C | null>(null);
  const [open, setOpen] = useState(startOpen);
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState<string | string[]>("Growth");
  const [name, setName] = useState("");
  const show = (c: C | null) => { setEdit(c); setName(c?.name ?? ""); setPlan(c?.plan ?? "Growth"); setOpen(true); };
  const save = () => {
    if (!name.trim()) return;
    if (edit) setRows(rows.map((r) => (r.name === edit.name ? { ...r, name, plan: String(plan) } : r)));
    else setRows([{ name, plan: String(plan), users: "0 / 50", leads: "0", calls: "—", health: 60, active: "—", status: "Trial · 14d" }, ...rows]);
    toast({ title: edit ? `${name} updated` : `${name} created`, sub: edit ? undefined : "Welcome email sent to admin · 14-day trial" });
    setOpen(false);
  };
  const setStatus = (c: C, status: string) => { setRows(rows.map((r) => (r.name === c.name ? { ...r, status } : r))); toast({ title: `${c.name} → ${status}` }); };
  return (
    <Page title="Clients / Tenants" crumb="LeadPilot / Super Admin / Clients" actions={<button className="btn primary sm" onClick={() => show(null)}><PlusIcon size={14} /> Add client</button>}>
      <div className="row"><SearchBox value={q} onChange={setQ} placeholder="Search clients" width={320} /><span className="muted small ml-auto">{rows.length} clients</span></div>
      <div className="card flush">
        <table className="tbl">
          <thead><tr><th>Client</th><th>Plan</th><th>Users</th><th>Leads</th><th>Calls (month)</th><th>Health</th><th>Last active</th><th>Status</th><th /></tr></thead>
          <tbody>{rows.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).map((c) => (
            <tr key={c.name}>
              <td><b>{c.name}</b></td><td>{c.plan}</td><td>{c.users}</td><td>{c.leads}</td><td>{c.calls}</td><td><Badge tone={healthTone(c.health)}>{c.health}</Badge></td><td>{c.active}</td>
              <td><Badge tone={c.status === "Active" ? "green" : c.status.startsWith("Trial") ? "blue" : c.status === "Suspended" ? "gray" : "red"}>{c.status}</Badge></td>
              <td><div className="row nowrap">
                <button className="btn xs" onClick={() => show(c)}>Edit</button>
                {c.status === "Suspended" ? <button className="btn xs" onClick={() => setStatus(c, "Active")}>Reactivate</button> : <button className="btn xs" style={{ color: "var(--red)" }} onClick={() => setStatus(c, "Suspended")}>Suspend</button>}
                <button className="btn xs" onClick={() => toast({ title: `Logged in as ${c.name} admin`, sub: "Support session · read-only · logged in audit" })}>Login as</button>
              </div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} title={edit ? `Edit ${edit.name}` : "Add client"} sub={edit ? `${edit.users} users · ${edit.leads} leads` : "Creates a new tenant with its own data"}
        footer={<><button className="btn" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary" onClick={save} disabled={!name.trim()}>{edit ? "Save changes" : "Create client"}</button></>}>
        <div className="col" style={{ gap: 12 }}>
          <div className="field"><label>Company name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunrise Homes Pvt Ltd" /></div>
          <div className="grid g2"><div className="field"><label>Industry</label><Select options={["Real estate", "Education", "Insurance", "Loans"]} /></div><div className="field"><label>GSTIN</label><input className="input" placeholder="27ABCDE1234F1Z5" /></div></div>
          <div className="grid g2"><div className="field"><label>Admin name</label><input className="input" placeholder="Full name" /></div><div className="field"><label>Admin email / mobile</label><input className="input" placeholder="admin@company.in" /></div></div>
          <div className="field"><label>Plan</label><Chips options={["Starter", "Growth", "Enterprise"]} value={plan} onChange={setPlan} /></div>
          <div className="grid g2"><div className="field"><label>User seats</label><input className="input" type="number" defaultValue={plan === "Starter" ? 10 : plan === "Growth" ? 50 : 250} key={String(plan)} /></div><div className="field"><label>Transcription minutes / month</label><input className="input" defaultValue="20,000" /></div></div>
          <div className="field"><label>Sarvam key</label><Chips options={["LeadPilot shared key", "Client's own key"]} value="LeadPilot shared key" /></div>
          <div>
            <ToggleRow on>Call recording</ToggleRow>
            <ToggleRow on>Call transcription</ToggleRow>
            <ToggleRow>WhatsApp Business API</ToggleRow>
            <ToggleRow>Multi-branch</ToggleRow>
          </div>
          <div className="field"><label>Data region</label><Select options={["India \u2013 Mumbai"]} /></div>
        </div>
      </Drawer>
    </Page>
  );
}
