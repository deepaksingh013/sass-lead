"use client";

import Link from "next/link";
import { useState } from "react";
import { Page, useUser } from "@/components/shell";
import { Avatar, Badge, Card, StatusBadge } from "@/components/ui";
import { Menu, useToast } from "@/components/interactive";
import { CheckIcon, ChevronDownIcon, MapPinIcon, MessageCircleIcon, PhoneIcon, PlayIcon, TrophyIcon } from "lucide-react";

const FOLLOWUPS = [
  { when: "Overdue 2d", late: true, name: "Shreya M.", status: "callback", note: "Asked to call Monday" },
  { when: "Overdue 2h", late: true, name: "Sunil Yadav", status: "interested", note: "Comparing 2 projects" },
  { when: "4:30 PM", name: "Ravi Kulkarni 🔥", status: "interested", note: "Plan site visit" },
  { when: "5:15 PM", name: "Pooja Shah", status: "sitevisit", note: "Confirm visit, send pin" },
  { when: "6:00 PM", name: "Anita Rao", status: "callback", note: "Missed your call 4:26 PM" },
];
const UPDATES = [
  { name: "Anita Rao", meta: "0:00 · 4:05 PM · Airtel IQ", ai: "Ringing", tone: "gray" as const },
  { name: "Nikhil Bose", meta: "1:55 · 3:58 PM · Airtel IQ", ai: "Call Back", tone: "amber" as const },
  { name: "Vivek Arora", meta: "4:21 · 3:47 PM · Airtel IQ", ai: "Site Visit", tone: "blue" as const },
];
const QUEUE = ["Ravi Kulkarni", "Mohit Gupta", "Sunil Yadav", "Anita Rao", "Pooja Shah"];

export default function MyDay() {
  const user = useUser();
  const toast = useToast();
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const [snoozed, setSnoozed] = useState<Record<string, string>>({});
  const [session, setSession] = useState(false);
  const [qi, setQi] = useState(0);
  const first = user?.role === "agent" ? "Priya" : user?.name.split(" ")[0];

  return (
    <Page title="My Day">
      <div className="grid" style={{ gridTemplateColumns: "1.6fr repeat(5, 1fr)" }}>
        <div className="card stat blue row nowrap" style={{ gap: 16 }}>
          <div className="ring" style={{ background: "conic-gradient(#fff 72%, rgba(255,255,255,.25) 0)", color: "#1d4ed8" }}>
            <div className="ring" style={{ width: 52, height: 52, background: "#2b59ff", color: "#fff", fontSize: 14 }}>72%</div>
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>Good evening, {first} 👋</div>
            <div className="small" style={{ opacity: 0.9 }}>108 of 150 calls · 6 site visits this week · 🔥 9-day streak</div>
            <div className="small" style={{ opacity: 0.9 }}><TrophyIcon size={14} /> Rank #1 in Team Amit</div>
          </div>
        </div>
        {([["2", "Overdue", "red"], ["5", "Due now", "amber"], ["6", "New leads", "green"], [String(3 - confirmed.length), "Calls to update", "blue"], ["4", "WhatsApp replies", "teal"]] as const).map(([v, l, c]) => (
          <div key={l} className="card stat" style={{ textAlign: "center" }}><div className="value" style={{ color: `var(--${c === "teal" ? "teal" : c})` }}>{v}</div><div className="label">{l}</div></div>
        ))}
      </div>

      <div className="grid main-side">
        <div className="col">
          <Card style={{ borderColor: "#6366f1" }} title={<><PlayIcon size={14} /> Work session</>} sub="next lead opens automatically after each update — no searching"
            right={<button className="btn green" onClick={() => { setSession(!session); toast({ title: session ? "Session paused" : "Work session started", sub: "23 leads in queue" }); }}>{session ? "❚❚ Pause session" : "▶ Start session (23 in queue)"}</button>}>
            <div className="row nowrap" style={{ gap: 14, alignItems: "flex-start" }}>
              <Avatar name={QUEUE[qi]} size="lg" />
              <div style={{ flex: 1 }}>
                <div className="row"><b style={{ fontSize: 17 }}>{QUEUE[qi]} {qi === 0 && "🔥"}</b><Badge tone="green">Score 86</Badge></div>
                <div className="row mt8"><Badge tone="blue">Visited site page 3× today</Badge></div>
                <div className="small muted mt8">+91 98xxxx4410 · Follow-up 4:30 PM · Interested</div>
              </div>
              <Link href="/whatsapp" className="btn"><MessageCircleIcon size={14} /> WhatsApp</Link>
            </div>
            <div className="note violet mt12">
              <b className="violet">Last note:</b> Wants 2BHK Andheri East. Brochure sent, read ✓✓. Asked about parking on WhatsApp.
            </div>
            <div className="row mt12">
              <span className="xs muted">Queue order: overdue → hot follow-ups due → new leads (under 5 min) → rest</span>
              {session && <button className="btn sm ml-auto" onClick={() => setQi((qi + 1) % QUEUE.length)}>Save &amp; next lead ›</button>}
            </div>
          </Card>

          <Card title="Today's follow-ups" right={<button className="link small" onClick={() => toast({ title: "2 overdue follow-ups moved to tomorrow 11 AM" })}>Bulk reschedule</button>}>
            <table className="tbl">
              <tbody>
                {FOLLOWUPS.map((f) => (
                  <tr key={f.name}>
                    <td className={f.late ? "red b" : ""}>{f.when}</td>
                    <td className="b"><Link href="/leads/ravi-kulkarni">{f.name}</Link></td>
                    <td>{f.status === "sitevisit" ? <Badge tone="blue">Site Visit Fixed</Badge> : <StatusBadge id={f.status} />}</td>
                    <td className="muted">{snoozed[f.name] ? `Snoozed · ${snoozed[f.name]}` : f.note}</td>
                    <td style={{ textAlign: "right" }}>
                      {f.late ? (
                        <Menu trigger={<button className="btn sm">Snooze <ChevronDownIcon size={14} /></button>} items={["Customer busy", "Travelling", "Asked to call later"].map((r) => ({ label: r, onClick: () => { setSnoozed({ ...snoozed, [f.name]: r }); toast({ title: `Snoozed ${f.name}`, sub: `Reason: ${r} · TL can see snooze count` }); } }))} />
                      ) : <Link href="/whatsapp" className="btn sm"><MessageCircleIcon size={14} /> WhatsApp</Link>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="xs muted mt8">Snooze needs a reason (customer busy / travelling / asked later) — TL sees snooze count.</div>
          </Card>
        </div>

        <div className="col">
          <Card title="Calls needing your update" right={<button className="link small" onClick={() => { setConfirmed(UPDATES.map((u) => u.name)); toast({ title: "3 call updates saved" }); }}>Confirm all</button>}>
            {UPDATES.map((u) => (
              <div className="list-row" key={u.name}>
                <div style={{ flex: 1 }}><b>{u.name}</b><div className="xs muted">{u.meta}</div></div>
                <Badge tone={u.tone}>{u.ai}</Badge>
                {confirmed.includes(u.name) ? <Badge tone="green"><CheckIcon size={14} /> Saved</Badge> : <button className="btn sm" onClick={() => setConfirmed([...confirmed, u.name])}>Confirm</button>}
              </div>
            ))}
            <div className="xs muted mt8">Not updated in 30 min → your Team Leader is told.</div>
          </Card>
          <Card title="WhatsApp replies">
            <div className="kv"><span className="b" style={{ color: "var(--ink)" }}>Ravi Kulkarni</span><span className="muted small">Parking ka kya hai?</span></div>
            <div className="kv"><span className="b" style={{ color: "var(--ink)" }}>Deepak Singh</span><span className="muted small"><MapPinIcon size={14} /> Location please</span></div>
            <div className="kv"><span className="b" style={{ color: "var(--ink)" }}>+91 99xxxx2210</span><span><Badge tone="blue">New lead</Badge></span></div>
            <Link href="/whatsapp" className="btn sm mt8">Open inbox →</Link>
          </Card>
        </div>
      </div>
    </Page>
  );
}
