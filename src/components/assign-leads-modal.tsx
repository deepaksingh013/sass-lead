"use client";

import { useMemo, useState } from "react";
import { CheckIcon, ListChecksIcon, ListOrderedIcon, UsersIcon } from "lucide-react";
import { Avatar } from "./ui";
import { Modal, Toggle } from "./interactive";
import { Select } from "./select";
import { SearchBox, matches } from "./search";
import { ALL_LEAD_COUNTS, STATUSES } from "@/lib/data";
import { useTeam } from "@/lib/team";

export type AssignResult = {
  mode: "selected" | "count";
  count: number;
  user: string;
  status: string; // status id or "all" (count mode)
  order: "oldest" | "newest";
  onlyUnassigned: boolean;
};

const QUICK = [25, 50, 100, 500];

/**
 * Assign leads two ways:
 *  1. the leads ticked in the table, or
 *  2. a number of leads taken from the top of a status list (oldest first by default).
 * All chosen leads go to one person.
 */
export function AssignLeadsModal({ selected, defaultMode, onClose, onDone }: {
  selected: number;
  defaultMode?: "selected" | "count";
  onClose: () => void;
  onDone: (r: AssignResult) => void;
}) {
  const { roles, members } = useTeam();
  const [mode, setMode] = useState<"selected" | "count">(defaultMode ?? (selected > 0 ? "selected" : "count"));
  const [num, setNum] = useState("60");
  const [status, setStatus] = useState("pending");
  const [order, setOrder] = useState<"oldest" | "newest">("oldest");
  const [onlyUnassigned, setOnlyUnassigned] = useState(true);
  const [role, setRole] = useState("all");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  const statusTotal = status === "all" ? ALL_LEAD_COUNTS.all : ALL_LEAD_COUNTS[status] ?? 0;
  // demo: about a third of each list is still unassigned
  const available = onlyUnassigned ? Math.max(1, Math.round(statusTotal * 0.35)) : statusTotal;
  const n = mode === "selected" ? selected : Math.max(0, Math.min(Number(num) || 0, available));
  const tooMany = mode === "count" && (Number(num) || 0) > available;

  // people who can receive leads: active, not on leave, not locked (Admin)
  const people = useMemo(() => members.filter((m) => m.active && !roles.find((r) => r.id === m.roleId)?.locked), [members, roles]);
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? "";
  const shown = people.filter((m) => (role === "all" || m.roleId === role) && matches(q, m.name, m.email, roleName(m.roleId)));

  const statusName = status === "all" ? "leads" : `${STATUSES.find((s) => s.id === status)?.name} leads`;
  const ready = n > 0 && !!picked && !tooMany;

  const summary = !n ? (mode === "count" ? "Enter how many leads" : "Tick leads in the table first")
    : !picked ? "Choose who gets them"
    : `${n.toLocaleString("en-IN")} ${mode === "count" ? statusName : "leads"} → ${picked}`;

  return (
    <Modal open onClose={onClose} size="lg" title="Assign leads" sub="Choose which leads, then who gets them"
      footer={<>
        <span className="small" style={{ fontWeight: ready ? 600 : 400, color: ready ? "var(--ink)" : "var(--muted)" }}>{summary}</span>
        <button className="btn ml-auto" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ready} onClick={() => onDone({ mode, count: n, user: picked!, status, order, onlyUnassigned })}><CheckIcon size={15} /> Assign {n ? n.toLocaleString("en-IN") : ""}</button>
      </>}>

      {/* 1 · which leads */}
      <div>
        <div className="small b" style={{ marginBottom: 8 }}>1. Which leads?</div>
        <div className="grid g2" style={{ gap: 8 }}>
          <ModeCard on={mode === "selected"} disabled={selected === 0} onClick={() => setMode("selected")} icon={<ListChecksIcon size={18} />}
            title={selected ? `Selected leads (${selected.toLocaleString("en-IN")})` : "Selected leads"} sub={selected ? "The leads you ticked in the table" : "Tick leads in the table to use this"} />
          <ModeCard on={mode === "count"} onClick={() => setMode("count")} icon={<ListOrderedIcon size={18} />}
            title="By number" sub="Take a number of leads from the top of a list" />
        </div>

        {mode === "count" && (
          <div className="card mt12" style={{ background: "#f8fafc", padding: 14 }}>
            <div className="grid g3" style={{ gap: 10 }}>
              <div className="field">
                <label>How many leads?</label>
                <input className="input" type="number" min={1} value={num} onChange={(e) => setNum(e.target.value)} style={{ borderColor: tooMany ? "var(--red)" : undefined }} />
              </div>
              <div className="field">
                <label>From status</label>
                <Select value={status} onChange={setStatus} options={[{ value: "all", label: "All statuses", sub: `${ALL_LEAD_COUNTS.all.toLocaleString("en-IN")} leads` }, ...STATUSES.filter((s) => s.column).map((s) => ({ value: s.id, label: s.name, dot: s.color, sub: `${(ALL_LEAD_COUNTS[s.id] ?? 0).toLocaleString("en-IN")} leads` }))]} />
              </div>
              <div className="field">
                <label>Pick from the top</label>
                <Select value={order} onChange={(v) => setOrder(v as "oldest" | "newest")} options={[{ value: "oldest", label: "Oldest first", sub: "waiting the longest" }, { value: "newest", label: "Newest first", sub: "most recent leads" }]} />
              </div>
            </div>
            <div className="row mt8" style={{ gap: 6 }}>
              {QUICK.map((x) => <button key={x} className={`chip ${Number(num) === x ? "on" : ""}`} onClick={() => setNum(String(x))}>{x}</button>)}
              <button className="chip" onClick={() => setNum(String(available))}>All {available.toLocaleString("en-IN")}</button>
              <span className="row small ml-auto" style={{ gap: 8 }}>Only unassigned <Toggle on={onlyUnassigned} onChange={setOnlyUnassigned} /></span>
            </div>
            <div className="xs mt8" style={{ color: tooMany ? "var(--red)" : "var(--muted)" }}>
              {tooMany ? `Only ${available.toLocaleString("en-IN")} ${statusName} available.` : `${available.toLocaleString("en-IN")} ${onlyUnassigned ? "unassigned " : ""}${statusName} available · the ${order} ${n.toLocaleString("en-IN")} will be assigned.`}
            </div>
          </div>
        )}
      </div>

      {/* 2 · who */}
      <div>
        <div className="row" style={{ marginBottom: 8 }}>
          <b className="small">2. Who gets them?</b>
          <span className="xs muted ml-auto">{shown.length} {shown.length === 1 ? "user" : "users"} · pick one</span>
        </div>
        <div className="row nowrap" style={{ gap: 8 }}>
          <SearchBox value={q} onChange={setQ} placeholder="Search by name, email or role" />
          <div style={{ width: 200, flexShrink: 0 }}>
            <Select value={role} onChange={setRole} options={[{ value: "all", label: "All roles" }, ...roles.filter((r) => !r.locked).map((r) => ({ value: r.id, label: r.name, dot: r.color }))]} />
          </div>
        </div>
        <div className="as-grid mt8">
          {shown.length === 0 && <div className="small muted" style={{ gridColumn: "1 / -1", padding: 20, textAlign: "center" }}>No one matches “{q}”.</div>}
          {shown.map((m) => {
            const on = picked === m.name;
            const r = roles.find((x) => x.id === m.roleId);
            return (
              <button key={m.id} type="button" disabled={m.leave} onClick={() => setPicked(on ? null : m.name)} className={`as-user ${on ? "on" : ""}`}>
                <Avatar name={m.name} size="sm" />
                <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                  <b className="small as-ellipsis">{m.name}</b>
                  <span className="xs muted as-ellipsis">{m.email}</span>
                  <span className="xs as-ellipsis" style={{ color: r?.color }}>{r?.name}{m.leave ? " · on leave" : ` · ${m.leads} pending`}</span>
                </span>
                {on ? (
                  <span className="as-radio on" />
                ) : <span className="as-radio" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="row xs muted" style={{ gap: 6 }}><UsersIcon size={13} /> All these leads go to the person you pick. Each lead keeps its status and history.</div>
    </Modal>
  );
}

function ModeCard({ on, disabled, onClick, icon, title, sub }: { on: boolean; disabled?: boolean; onClick: () => void; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`as-mode ${on ? "on" : ""}`}>
      <span className="as-mode-ico">{icon}</span>
      <span style={{ textAlign: "left" }}><b className="small" style={{ display: "block" }}>{title}</b><span className="xs muted">{sub}</span></span>
      <span className={`as-radio ${on ? "on" : ""}`} />
    </button>
  );
}
