"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Avatar, Badge } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { SearchBox } from "@/components/search";

const U: [string, string, string, string, string][] = [
  ["Rahul Kapoor", "admin@acmerealty.in", "Acme Realty Pvt Ltd", "Admin", "Now"], ["Amit Verma", "amit@acmerealty.in", "Acme Realty Pvt Ltd", "Team Leader", "5 min ago"],
  ["Priya Sharma", "priya@acmerealty.in", "Acme Realty Pvt Ltd", "Agent", "Now"], ["Ankita Desai", "ankita@brightpath.edu", "BrightPath Education", "Admin", "1 hr ago"],
  ["Vivek Rao", "vivek@novains.in", "Nova Insurance", "Admin", "Yesterday"], ["Shreya Patil", "shreya@finedge.in", "FinEdge Loans", "Branch Head", "10 min ago"],
  ["Manish Jain", "manish@skylinemotors.in", "Skyline Motors", "Admin", "2 days ago"],
];

export default function GlobalUsers() {
  const toast = useToast();
  const [q, setQ] = useState("");
  return (
    <Page title="Global Users" crumb="LeadPilot / Super Admin / Users">
      <SearchBox value={q} onChange={setQ} placeholder="Search by name, email or client" width={360} />
      <div className="card flush">
        <table className="tbl">
          <thead><tr><th>User</th><th>Client</th><th>Role</th><th>Last active</th><th>2FA</th><th /></tr></thead>
          <tbody>{U.filter((u) => u.join(" ").toLowerCase().includes(q.toLowerCase())).map(([n, e, c, r, l], i) => (
            <tr key={e}><td><div className="row nowrap"><Avatar name={n} size="sm" /><div><b>{n}</b><div className="sub">{e}</div></div></div></td><td>{c}</td><td>{r}</td><td>{l}</td><td>{i % 3 ? <Badge tone="green">On</Badge> : <Badge tone="gray">Off</Badge>}</td>
              <td><div className="row nowrap"><button className="btn xs" onClick={() => toast({ title: `Password reset link sent to ${e}` })}>Reset password</button><button className="btn xs" onClick={() => toast({ title: `${n} signed out of all devices` })}>Force logout</button></div></td></tr>
          ))}</tbody>
        </table>
      </div>
    </Page>
  );
}
