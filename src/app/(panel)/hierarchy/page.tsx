"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon, ChevronRightIcon as ArrowIcon, PencilIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Avatar, Card, Note } from "@/components/ui";
import { ACCESS_LABEL, orderedRoles, useTeam, type Member } from "@/lib/team";

export default function Hierarchy() {
  const { roles, members } = useTeam();
  const [closed, setClosed] = useState<string[]>([]);
  const active = members.filter((m) => m.active);
  const role = (id: string) => roles.find((r) => r.id === id);
  const reports = (id: string | null) => active.filter((m) => m.managerId === id);
  const all = (id: string): number => reports(id).reduce((n, m) => n + 1 + all(m.id), 0);
  const tops = active.filter((m) => !m.managerId || !active.some((x) => x.id === m.managerId));

  const Node = ({ m, depth }: { m: Member; depth: number }) => {
    const r = role(m.roleId);
    const kids = reports(m.id);
    const isClosed = closed.includes(m.id);
    return (
      <>
        <div className="row" style={{ gap: 10, padding: "9px 14px", paddingLeft: 14 + depth * 30, borderBottom: "1px solid var(--line-2)" }}>
          {kids.length ? (
            <button className="btn xs ghost" style={{ padding: 2 }} onClick={() => setClosed(isClosed ? closed.filter((x) => x !== m.id) : [...closed, m.id])}>
              {isClosed ? <ChevronRightIcon size={15} /> : <ChevronDownIcon size={15} />}
            </button>
          ) : <span style={{ width: 19 }} />}
          <Avatar name={m.name} size="sm" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <b className="small">{m.name}</b>
            <div className="xs muted">{m.team !== "—" ? m.team : m.branch}</div>
          </div>
          <span className="badge" style={{ background: `${r?.color}18`, color: r?.color, border: `1px solid ${r?.color}40` }}>{r?.name ?? "No role"}</span>
          <span className="xs muted" style={{ width: 90, textAlign: "right" }}>{kids.length ? `${all(m.id)} below` : ""}</span>
        </div>
        {!isClosed && kids.map((k) => <Node key={k.id} m={k} depth={depth + 1} />)}
      </>
    );
  };

  return (
    <Page title="Team Hierarchy" crumb="Acme Realty / Team / Hierarchy"
      actions={<><Link href="/setup/roles" className="btn sm"><PencilIcon size={14} /> Edit roles</Link><Link href="/users" className="btn primary sm">Manage people</Link></>}>
      {/* role chain */}
      <Card title="Reporting chain" sub="from your roles">
        <div className="row" style={{ gap: 8 }}>
          {orderedRoles(roles).map(({ role: r, depth }, i) => (
            <span key={r.id} className="row" style={{ gap: 8 }}>
              {i > 0 && <ArrowIcon size={16} color="var(--muted)" />}
              <span className="card" style={{ padding: "8px 12px", borderColor: r.color, borderWidth: 2, marginLeft: i > 0 && depth === 0 ? 12 : 0 }}>
                <b className="small" style={{ color: r.color }}>{r.name}</b>
                <div className="xs muted">{active.filter((m) => m.roleId === r.id).length} people · sees {ACCESS_LABEL[r.access].toLowerCase().replace(" leads", "")}</div>
              </span>
            </span>
          ))}
        </div>
      </Card>

      <Card title="Who reports to whom" sub="click ▾ to fold a team" flush>
        {tops.map((m) => <Node key={m.id} m={m} depth={0} />)}
      </Card>

      <Note tone="blue">A manager sees the leads, calls and follow-ups of everyone below them. Change someone&apos;s manager from <b>Users → Edit</b>.</Note>
    </Page>
  );
}
