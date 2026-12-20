"use client";

import { useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { NoResults, SearchBox, matches } from "@/components/search";

type T = { id: string; client: string; subject: string; pri: string; status: string; age: string; msgs: string[] };
const TICKETS: T[] = [
  { id: "#4821", client: "Nova Insurance", subject: "Recordings missing for 6 agents", pri: "High", status: "Open", age: "2 hrs", msgs: ["Since yesterday recordings are not coming for 6 agents on Mobile App.", "Agent: Checking — looks like recorder permission was turned off after Android update."] },
  { id: "#4819", client: "Skyline Motors", subject: "Unable to login after password reset", pri: "Urgent", status: "Open", age: "5 hrs", msgs: ["Reset the password but account still locked."] },
  { id: "#4815", client: "Acme Realty Pvt Ltd", subject: "Marathi transcripts showing in Hindi", pri: "Medium", status: "Pending", age: "1 day", msgs: ["Some Marathi calls are transcribed as Hindi."] },
  { id: "#4810", client: "GreenLeaf Solar", subject: "Need 10 more seats", pri: "Low", status: "Resolved", age: "2 days", msgs: ["Please add 10 seats.", "Agent: Done — 10 seats added."] },
];

export default function Tickets() {
  const toast = useToast();
  const [list, setList] = useState(TICKETS);
  const [sel, setSel] = useState(0);
  const [reply, setReply] = useState("");
  const [q, setQ] = useState("");
  const t = list[sel];
  const update = (patch: Partial<T>) => setList(list.map((x, i) => (i === sel ? { ...x, ...patch } : x)));
  return (
    <Page title="Support Tickets" crumb="LeadPilot / Super Admin / Tickets">
      <div className="grid side-main">
        <Card title="Tickets" flush>
          <div style={{ padding: 10, borderBottom: "1px solid var(--line)" }}><SearchBox value={q} onChange={setQ} placeholder="Search ticket, client or subject" /></div>
          {list.map((x, i) => !matches(q, x.id, x.client, x.subject, x.status) ? null : (
            <div key={x.id} className="list-row" style={{ padding: "10px 14px", cursor: "pointer", background: i === sel ? "#eef2ff" : undefined }} onClick={() => setSel(i)}>
              <div style={{ flex: 1 }}><b className="small">{x.id} · {x.subject}</b><div className="xs muted">{x.client} · {x.age}</div></div>
              <Badge tone={x.status === "Resolved" ? "green" : x.pri === "Urgent" ? "red" : x.pri === "High" ? "amber" : "gray"}>{x.status === "Resolved" ? "Resolved" : x.pri}</Badge>
            </div>
          ))}
        </Card>
        <Card title={`${t.id} · ${t.subject}`} sub={`${t.client} · ${t.status}`} right={t.status !== "Resolved" && <button className="btn sm" onClick={() => { update({ status: "Resolved" }); toast({ title: `${t.id} resolved`, sub: "Client notified by email" }); }}>Mark resolved</button>}>
          <div className="col" style={{ gap: 8 }}>{t.msgs.map((m, i) => <div key={i} className="note" style={{ background: m.startsWith("Agent:") ? "#eef2ff" : "#f8fafc", borderColor: "var(--line)" }}>{m}</div>)}</div>
          <div className="row mt12"><input className="input" placeholder="Reply to client…" value={reply} onChange={(e) => setReply(e.target.value)} /><button className="btn primary" onClick={() => { if (!reply.trim()) return; update({ msgs: [...t.msgs, `Agent: ${reply}`], status: t.status === "Open" ? "Pending" : t.status }); setReply(""); toast({ title: "Reply sent" }); }}>Send</button></div>
        </Card>
      </div>
    </Page>
  );
}
