"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlarmClockIcon, AlertTriangleIcon, ArmchairIcon, ChevronRightIcon, CircleCheckIcon, HeartPulseIcon, InboxIcon, LifeBuoyIcon, PauseCircleIcon, PlusIcon, ShieldAlertIcon,
  type LucideIcon,
} from "lucide-react";
import { Page } from "@/components/shell";
import { Badge, Card } from "@/components/ui";
import { SupportCard } from "@/components/tickets";
import { NumBars, StatusBreakdown, Tile, pctText } from "@/components/client-stats";
import { useClients } from "@/lib/clients";
import { num, totalStats } from "@/lib/client-stats";
import { fmt, healthTone } from "@/lib/data";
import { useTickets } from "@/lib/tickets";
import { REQUEST_STATUSES, useSetupRequests } from "@/lib/setup-requests";
import { useSupportAccess } from "@/lib/support-access";

const NEW_CLIENTS: [string, number][] = [["Jul", 4], ["Aug", 6], ["Sep", 7], ["Oct", 9], ["Nov", 8], ["Dec", 9]];

interface Todo { icon: LucideIcon; tone: "red" | "amber" | "blue" | "violet"; n: number; text: string; sub: string; href: string }

export default function SuperDashboard() {
  const clients = useClients();
  const tickets = useTickets();
  const requests = useSetupRequests();
  const access = useSupportAccess();
  const t = useMemo(() => totalStats(clients), [clients]);
  const max = Math.max(...NEW_CLIENTS.map((m) => m[1]));

  const seats = clients.reduce((a, c) => a + c.limits.seats, 0);
  const used = clients.reduce((a, c) => a + num(c.users.split("/")[0]), 0);
  const trialDays = (s: string) => Number(s.match(/Trial · (\d+)d/)?.[1] ?? 99);
  const atRisk = clients.filter((c) => c.health < 50);
  const trials = clients.filter((c) => trialDays(c.status) <= 7);
  const suspended = clients.filter((c) => c.status === "Suspended");
  const fullSeats = clients.filter((c) => { const u = num(c.users.split("/")[0]); return c.limits.seats > 0 && u / c.limits.seats >= 0.9; });
  const openT = tickets.filter((x) => x.status === "Open");
  const urgent = tickets.filter((x) => x.status !== "Resolved" && x.priority === "Urgent");
  const newReq = requests.filter((r) => r.status === "New");
  const live = access.sessions.filter((s) => !s.end);
  const week = Date.now() - 7 * 864e5;
  const one = (list: { id: string }[], fallback: string) => (list.length === 1 ? `/super/clients/${list[0].id}` : fallback);

  const todos: Todo[] = ([
    { icon: LifeBuoyIcon, tone: "red", n: openT.length, text: "Tickets need your reply", sub: urgent.length ? `${urgent.length} urgent` : "Oldest first", href: "/super/tickets" },
    { icon: InboxIcon, tone: "blue", n: newReq.length, text: "New setup requests", sub: "From the website form — call them", href: "/super/requests" },
    { icon: AlarmClockIcon, tone: "amber", n: trials.length, text: "Trials ending this week", sub: trials.map((c) => c.name).join(", "), href: one(trials, "/super/clients") },
    { icon: HeartPulseIcon, tone: "red", n: atRisk.length, text: "Clients at risk (health < 50)", sub: atRisk.map((c) => c.name).join(", "), href: "/super/health" },
    { icon: ArmchairIcon, tone: "violet", n: fullSeats.length, text: "Clients almost out of seats", sub: "Good time to offer more users", href: one(fullSeats, "/super/clients") },
    { icon: PauseCircleIcon, tone: "amber", n: suspended.length, text: "Panels turned off", sub: suspended.map((c) => c.name).join(", "), href: one(suspended, "/super/clients") },
    { icon: ShieldAlertIcon, tone: "red", n: live.length, text: "Login-as sessions still open", sub: live.map((s) => s.clientName).join(", "), href: "/super/audit" },
  ] as Todo[]).filter((x) => x.n > 0);

  const plans = (["Starter", "Growth", "Enterprise", "Custom"] as const).map((p) => [p, clients.filter((c) => c.plan === p).length] as [string, number]).filter((x) => x[1] > 0);
  const funnel = REQUEST_STATUSES.map((s) => [s, requests.filter((r) => r.status === s).length] as [string, number]);

  return (
    <Page title="Super Admin Dashboard" crumb="LeadPilot / Super Admin" actions={<>
      <Link className="btn sm" href="/super/clients">All clients</Link>
      <Link className="btn primary sm" href="/super/clients/new"><PlusIcon size={14} /> Add client</Link>
    </>}>
      <div className="cs-tiles six">
        <Tile label="Clients" value={fmt(t.clients)} sub={`${t.active} active · ${t.trial} on trial`} tone="blue" />
        <Tile label="Users" value={fmt(used)} sub={`${pctText(used, seats)} of ${fmt(seats)} seats used`} />
        <Tile label="Total leads" value={fmt(t.leads)} sub={`${fmt(t.importedToday)} added today`} />
        <Tile label="Imported this month" value={fmt(t.importedMonth)} sub={pctText(t.importedMonth, t.leads) + " of all leads"} />
        <Tile label="Callers" value={fmt(t.callers)} sub={`${fmt(t.tls)} team leaders · ${t.admins} admins`} />
        <Tile label="Branches" value={fmt(t.branches)} sub={`${(t.branches / Math.max(1, t.clients)).toFixed(1)} per client`} />
        <Tile label="Calls this month" value={fmt(t.callsMonth)} sub={t.callers ? `${fmt(Math.round(t.callsMonth / t.callers))} per caller` : undefined} />
        <Tile label="Converted" value={fmt(t.converted)} sub={pctText(t.converted, t.leads) + " of leads"} tone="green" />
        <Tile label="Overdue follow-ups" value={fmt(t.overdue)} sub="all clients" tone={t.overdue ? "red" : undefined} />
        <Tile label="Open tickets" value={fmt(tickets.filter((x) => x.status !== "Resolved").length)} sub={`${openT.length} need your reply`} tone={openT.length ? "red" : undefined} />
        <Tile label="At-risk clients" value={fmt(atRisk.length)} sub="health below 50" tone={atRisk.length ? "red" : undefined} />
        <Tile label="Panels off" value={fmt(suspended.length)} sub="turned off by you" />
      </div>

      <div className="sd-two">
        <div className="card sd-todo">
          <div className="cs-ch"><b>Needs your attention</b><span className="xs muted">{todos.length ? `${todos.length} things` : "nothing pending"}</span></div>
          {todos.length === 0 ? (
            <div className="sd-clear"><CircleCheckIcon size={20} /> All clear. Nothing needs you right now.</div>
          ) : todos.map((x) => (
            <Link key={x.text} href={x.href} className={`sd-item ${x.tone}`}>
              <span className="sd-ico"><x.icon size={16} /></span>
              <b className="sd-n">{x.n}</b>
              <span className="sd-txt"><span>{x.text}</span>{x.sub && <em>{x.sub}</em>}</span>
              <ChevronRightIcon size={15} className="sd-go" />
            </Link>
          ))}
        </div>
        <div className="card cs-card">
          <div className="cs-ch"><b>All leads by status</b><span className="xs muted">{fmt(t.leads)} leads · all clients</span></div>
          <StatusBreakdown rows={t.statuses} total={t.leads} />
        </div>
      </div>

      <div className="sd-three">
        <div className="card cs-card">
          <div className="cs-ch"><b>Leads per client</b><Link className="link xs" href="/super/clients" style={{ marginLeft: "auto" }}>All →</Link></div>
          <NumBars rows={[...t.rows].sort((a, b) => b.s.leads - a.s.leads).slice(0, 10).map(({ c, s }) => [c.name, s.leads] as [string, number])} color="#8b5cf6" />
        </div>
        <div className="card cs-card">
          <div className="cs-ch"><b>Where leads came from</b><span className="xs muted">all clients</span></div>
          <NumBars rows={t.sources} />
          <div className="cs-ch" style={{ marginTop: 16 }}><b>Clients by plan</b></div>
          <NumBars rows={plans} />
        </div>
        <div className="card cs-card">
          <div className="cs-ch"><b>Setup requests</b><Link className="link xs" href="/super/requests" style={{ marginLeft: "auto" }}>Open →</Link></div>
          <NumBars rows={funnel} color="#10b981" />
          <div className="cs-ch" style={{ marginTop: 16 }}><b>New clients per month</b></div>
          <div className="vbars">{NEW_CLIENTS.map(([m, v]) => <div key={m}><em>{v}</em><span className="b" style={{ height: `${(v / max) * 100}%` }} />{m}</div>)}</div>
        </div>
      </div>

      <Card title="Clients needing attention" sub="Lowest health first" right={<Link className="link small" href="/super/health">All health →</Link>} flush>
        <div className="cs-scroll">
          <table className="tbl">
            <thead><tr><th>Client</th><th>Plan</th><th>Users</th><th className="num">Leads</th><th>Health</th><th>Last active</th><th>Status</th><th /></tr></thead>
            <tbody>{[...t.rows].sort((a, b) => a.c.health - b.c.health).slice(0, 5).map(({ c, s }) => (
              <tr key={c.id}>
                <td><Link href={`/super/clients/${c.id}`} className="cs-cname"><b>{c.name}</b><ChevronRightIcon size={13} /></Link></td><td>{c.plan}</td><td className="nowrap">{c.users}</td><td className="num">{fmt(s.leads)}</td>
                <td><Badge tone={healthTone(c.health)}>{c.health}</Badge></td><td>{c.active}</td>
                <td><Badge tone={c.status === "Active" ? "green" : c.status.startsWith("Trial") ? "blue" : c.status === "Suspended" ? "gray" : "red"}>{c.status}</Badge></td>
                <td><Link className="btn xs" href={`/super/clients/${c.id}`}>Details</Link></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Card>

      <div className="sd-three">
        <Card title="Platform">
          <div className="kv"><span>API uptime (30d)</span><span>99.97%</span></div>
          <div className="kv"><span>Transcription queue</span><span>142 · ~2 min</span></div>
          <div className="kv"><span>Meta Lead Ads sync</span><span style={{ color: "var(--green)" }}>OK</span></div>
          <div className="kv"><span>Airtel IQ sync</span><span style={{ color: "var(--green)" }}>OK</span></div>
        </Card>
        <SupportCard />
        <Card title="Login as" right={<Link className="link small" href="/super/audit">Log →</Link>}>
          <div className="kv"><span>Open now</span><span style={{ color: live.length ? "var(--red)" : undefined, fontWeight: 700 }}>{live.length}</span></div>
          <div className="kv"><span>Sessions in last 7 days</span><span style={{ fontWeight: 700 }}>{access.sessions.filter((x) => new Date(x.start).getTime() > week).length}</span></div>
          <div className="kv"><span>Clients opened (7 days)</span><span style={{ fontWeight: 700 }}>{new Set(access.sessions.filter((x) => new Date(x.start).getTime() > week).map((x) => x.clientId)).size}</span></div>
          <div className="xs muted" style={{ marginTop: 8, display: "flex", gap: 6 }}><AlertTriangleIcon size={13} /> Every login is logged here. The client is not shown anything.</div>
        </Card>
      </div>
    </Page>
  );
}

