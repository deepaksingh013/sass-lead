"use client";

import { useEffect, useState } from "react";
import { Page } from "@/components/shell";
import { Avatar, Badge } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";
import Link from "next/link";
import { useClients } from "@/lib/clients";
import { Pagination } from "@/components/pagination";

const U: [string, string, string, string, string][] = [
  ["Rahul Kapoor", "admin@acmerealty.in", "Acme Realty Pvt Ltd", "Admin", "Now"], ["Amit Verma", "amit@acmerealty.in", "Acme Realty Pvt Ltd", "Team Leader", "5 min ago"],
  ["Priya Sharma", "priya@acmerealty.in", "Acme Realty Pvt Ltd", "Agent", "Now"], ["Ankita Desai", "ankita@brightpath.edu", "BrightPath Education", "Admin", "1 hr ago"],
  ["Vivek Rao", "vivek@novains.in", "Nova Insurance", "Admin", "Yesterday"], ["Shreya Patil", "shreya@finedge.in", "FinEdge Loans", "Branch Head", "10 min ago"],
  ["Manish Jain", "manish@skylinemotors.in", "Skyline Motors", "Admin", "2 days ago"],
];

export default function GlobalUsers() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const clients = useClients();
  const [client, setClient] = useState("All");
  const [role, setRole] = useState("All");
  // every client's admin from the client list, plus the demo users
  const all: [string, string, string, string, string][] = [
    ...U,
    ...clients.filter((c) => c.admin.email && !U.some((u) => u[1] === c.admin.email)).map((c) => [c.admin.name, c.admin.email, c.name, "Admin", c.active === "—" ? "Not logged in yet" : c.active] as [string, string, string, string, string]),
  ];
  const roles = [...new Set(all.map((u) => u[3]))];
  const rows = all.filter((u) => (client === "All" || u[2] === client) && (role === "All" || u[3] === role) && u.join(" ").toLowerCase().includes(q.toLowerCase()));
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(0), [q, client, role]);
  const paged = rows.slice(page * pageSize, (page + 1) * pageSize);
  const idOf = (name: string) => clients.find((c) => c.name === name)?.id;
  return (
    <Page title="Global Users" crumb="LeadPilot / Super Admin / Users">
      <div className="list-tools">
        <SearchBox value={q} onChange={setQ} placeholder="Search by name, email or client" width={320} />
        <Select label="Client" value={client} onChange={setClient} options={["All", ...clients.map((c) => c.name)]} />
        <Select label="Role" value={role} onChange={setRole} options={["All", ...roles]} />
        <span className="muted small ml-auto">{rows.length} users</span>
      </div>
      <div className="card flush list-fill">
        <div className="tbl-wrap tbl-scroll">
        <table className="tbl">
          <thead><tr><th className="lv-sn">#</th><th>User</th><th>Client</th><th>Role</th><th>Last active</th><th>2FA</th><th /></tr></thead>
          <tbody>{paged.map(([n, e, c, r, l], i) => { const gi = page * pageSize + i; return (
            <tr key={e}><td className="lv-sn">{gi + 1}</td><td><div className="row nowrap"><Avatar name={n} size="sm" /><div><b>{n}</b><div className="sub">{e}</div></div></div></td><td>{idOf(c) ? <Link className="link" href={`/super/clients/${idOf(c)}`}>{c}</Link> : c}</td><td>{r}</td><td>{l}</td><td>{gi % 3 ? <Badge tone="green">On</Badge> : <Badge tone="gray">Off</Badge>}</td>
              <td><div className="row nowrap"><button className="btn xs" onClick={() => toast({ title: `Password reset link sent to ${e}` })}>Reset password</button><button className="btn xs" onClick={() => toast({ title: `${n} signed out of all devices` })}>Force logout</button></div></td></tr>
          ); })}</tbody>
        </table>
        </div>
        {rows.length > 0 && <Pagination sticky={false} page={page} pageSize={pageSize} total={rows.length} onPage={setPage} onPageSize={setPageSize} />}
      </div>
    </Page>
  );
}
