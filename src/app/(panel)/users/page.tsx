"use client";

import { useEffect, useState } from "react";
import { ArrowUpIcon, PencilIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { Page } from "@/components/shell";
import { Avatar, Badge, Note, Stat } from "@/components/ui";
import { Chips, Modal, ToggleRow, useToast } from "@/components/interactive";
import { saveTeam, useTeam, type Member } from "@/lib/team";
import { NoResults, SearchBox, matches } from "@/components/search";
import { Select } from "@/components/select";
import { Pagination } from "@/components/pagination";

const TEAMS = ["Team Amit V.", "Team Neha J.", "—"];
const BRANCHES = ["Mumbai – Andheri", "Thane", "Pune – Baner", "All"];

type Form = { id?: string; name: string; email: string; roleId: string; managerId: string | null; team: string; branch: string };

export default function Users() {
  const toast = useToast();
  const { roles, members } = useTeam();
  const [deact, setDeact] = useState<Member | null>(null);
  const [to, setTo] = useState<string | string[]>("One person");
  const [form, setForm] = useState<Form | null>(null);
  const [q, setQ] = useState("");

  const role = (id: string) => roles.find((r) => r.id === id);
  const shownMembers = members.filter((m) => matches(q, m.name, m.email, m.team, m.branch, role(m.roleId)?.name));
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(0), [q]);
  const pagedMembers = shownMembers.slice(page * pageSize, (page + 1) * pageSize);
  const person = (id: string | null) => members.find((m) => m.id === id);
  const setMembers = (list: Member[]) => saveTeam({ members: list });

  // people who can be this role's manager = active people whose role is the role it reports to
  const managersFor = (roleId: string) => {
    const r = role(roleId);
    return r?.reportsTo ? members.filter((m) => m.active && m.roleId === r.reportsTo) : [];
  };
  const pickRole = (roleId: string) => form && setForm({ ...form, roleId, managerId: managersFor(roleId)[0]?.id ?? null });

  const openInvite = () => {
    const def = roles.find((r) => r.id === "agent") ?? roles[roles.length - 1];
    setForm({ name: "", email: "", roleId: def.id, managerId: managersFor(def.id)[0]?.id ?? null, team: TEAMS[0], branch: BRANCHES[0] });
  };
  const openEdit = (m: Member) => setForm({ id: m.id, name: m.name, email: m.email, roleId: m.roleId, managerId: m.managerId, team: m.team, branch: m.branch });

  const save = () => {
    if (!form) return;
    if (form.id) {
      setMembers(members.map((m) => (m.id === form.id ? { ...m, roleId: form.roleId, managerId: form.managerId, team: form.team, branch: form.branch } : m)));
      toast({ title: `${form.name} updated`, sub: `${role(form.roleId)?.name}${form.managerId ? ` · reports to ${person(form.managerId)?.name}` : ""}` });
    } else {
      const nm = form.name.trim() || form.email.split("@")[0].replace(/^\w/, (c) => c.toUpperCase());
      setMembers([...members, { id: `m${Date.now()}`, name: nm, email: form.email, roleId: form.roleId, managerId: form.managerId, team: form.team, branch: form.branch, leads: 0, last: "Invited", active: true }]);
      toast({ title: "Invite sent", sub: `${form.email} · ${role(form.roleId)?.name}` });
    }
    setForm(null);
  };

  const managers = form ? managersFor(form.roleId) : [];
  const formRole = form ? role(form.roleId) : undefined;

  return (
    <Page title="Users" crumb="Acme Realty / Team / Users" actions={<button className="btn primary sm" onClick={openInvite}><PlusIcon size={14} /> Invite user</button>}>
      <div className="grid g4">
        <Stat label="Active users" value={members.filter((u) => u.active).length} hint="42 / 50 seats" />
        <Stat label="On leave" value={members.filter((u) => u.leave).length} hint="leads auto-skipped" />
        <Stat label="Roles" value={roles.length} hint={<Link href="/setup/roles" className="link xs">Manage roles →</Link>} />
        <Stat label="Deactivated (90 days)" value="3" hint="leads transferred" />
      </div>
      <div className="list-tools"><SearchBox value={q} onChange={setQ} placeholder="Search people by name, email, role, team or branch" /></div>
      <div className="card flush list-fill">
        <div className="tbl-wrap tbl-scroll">
        <table className="tbl">
          <thead><tr><th className="lv-sn">#</th><th>User</th><th>Role</th><th>Reports to</th><th>Team</th><th>Branch</th><th>Open leads</th><th>Status</th><th /></tr></thead>
          <tbody>{shownMembers.length === 0 && <NoResults q={q} onClear={() => setQ("")} colSpan={9} />}{pagedMembers.map((u, i) => {
            const r = role(u.roleId);
            return (
              <tr key={u.id} style={{ opacity: u.active ? 1 : 0.5 }}>
                <td className="lv-sn">{page * pageSize + i + 1}</td>
                <td><div className="row nowrap"><Avatar name={u.name} size="sm" /><div><b>{u.name}</b><div className="sub">{u.email}</div></div></div></td>
                <td><span className="row nowrap small" style={{ gap: 6 }}><span style={{ width: 9, height: 9, borderRadius: 3, background: r?.color ?? "#94a3b8" }} />{r?.name ?? "No role"}</span></td>
                <td className="small">{person(u.managerId)?.name ?? <span className="muted">—</span>}</td>
                <td>{u.team}</td><td>{u.branch}</td><td>{u.leads || "—"}</td>
                <td>{!u.active ? <Badge tone="gray">Deactivated</Badge> : u.leave ? <Badge tone="amber">On leave</Badge> : u.last === "Invited" ? <Badge tone="blue">Invited</Badge> : <Badge tone="green">Active</Badge>}</td>
                <td><div className="row nowrap">
                  {u.active && !r?.locked && <button className="btn xs" onClick={() => openEdit(u)}><PencilIcon size={12} /> Edit</button>}
                  {u.active && r?.access === "own" && <button className="btn xs" onClick={() => { setMembers(members.map((x) => (x.id === u.id ? { ...x, leave: !x.leave } : x))); toast({ title: `${u.name} ${u.leave ? "back from leave" : "marked on leave"}` }); }}>{u.leave ? "End leave" : "Leave"}</button>}
                  {u.active && !r?.locked && <button className="btn xs" style={{ color: "var(--red)" }} onClick={() => setDeact(u)}>Deactivate</button>}
                </div></td>
              </tr>
            );
          })}</tbody>
        </table>
        </div>
        {shownMembers.length > 0 && <Pagination sticky={false} page={page} pageSize={pageSize} total={shownMembers.length} onPage={setPage} onPageSize={setPageSize} />}
      </div>

      <Modal open={!!deact} onClose={() => setDeact(null)} title={`Deactivate ${deact?.name}`} sub={`${deact?.leads ?? 0} open leads · 14 follow-ups`}
        footer={<><button className="btn" onClick={() => setDeact(null)}>Cancel</button><button className="btn primary" onClick={() => {
          if (!deact) return; const before = members;
          setMembers(members.map((x) => (x.id === deact.id ? { ...x, active: false, leads: 0 } : x.managerId === deact.id ? { ...x, managerId: deact.managerId } : x)));
          toast({ title: `${deact.name} deactivated`, sub: `${deact.leads} leads transferred · their team now reports to ${person(deact.managerId)?.name ?? "—"}`, actions: [{ label: "Undo", light: true, onClick: () => setMembers(before) }] });
          setDeact(null);
        }}>Deactivate &amp; transfer</button></>}>
        <div className="field"><label>Move their leads to</label><Chips options={["One person", "Unassigned pool"]} value={to} onChange={setTo} /></div>
        {to === "One person" && <div className="field mt12"><Select options={[...members.filter((m) => m.active && m.id !== deact?.id && m.roleId === deact?.roleId).map((m) => `${m.name} (${m.leads} pending)`)]} /></div>}
        <div className="mt12">
          <ToggleRow on>Move follow-ups with leads</ToggleRow>
          <ToggleRow on>Keep their calls &amp; recordings on the leads</ToggleRow>
          <ToggleRow on>Log out from app &amp; web now</ToggleRow>
        </div>
        <Note tone="green">Anyone who reported to them moves up to their manager. Re-activate any time, history stays.</Note>
      </Modal>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? `Edit ${form.name}` : "Invite user"} size="sm"
        footer={<><button className="btn" onClick={() => setForm(null)}>Cancel</button><button className="btn primary" disabled={!form?.id && !form?.email.includes("@") && !/^\d{10}$/.test(form?.email ?? "")} onClick={save}>{form?.id ? "Save" : "Send invite"}</button></>}>
        {form && (
          <div className="col" style={{ gap: 12 }}>
            {!form.id && <>
              <div className="field"><label>Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Tanvi Rao" /></div>
              <div className="field"><label>Email or mobile</label><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value.trim() })} placeholder="tanvi@acmerealty.in" /></div>
            </>}
            <div className="field">
              <label>Role</label>
              <Select options={[...roles.filter((r) => !r.locked).map((r) => ({ value: r.id, label: r.name, dot: r.color }))]} value={form.roleId} onChange={(v) => pickRole(v)} />
              <Link href="/setup/roles" className="link xs">+ Create a new role</Link>
            </div>
            <div className="field">
              <label>Reports to</label>
              {formRole?.reportsTo ? (
                managers.length ? (
                  <Select options={[...managers.map((m) => ({ value: String(m.id), label: `${m.name} · ${role(m.roleId)?.name}` }))]} value={form.managerId ?? ""} onChange={(v) => setForm({ ...form, managerId: v || null })} />
                ) : <Note>No one has the <b>{role(formRole.reportsTo)?.name}</b> role yet. Invite them first.</Note>
              ) : <div className="input muted">Top of company</div>}
              {formRole?.reportsTo && <div className="xs muted row" style={{ gap: 4 }}><ArrowUpIcon size={11} /> {formRole.name}s report to a {role(formRole.reportsTo)?.name}</div>}
            </div>
            <div className="grid g2">
              <div className="field"><label>Team</label><Select options={[...TEAMS.map((t) => String(t))]} value={form.team} onChange={(v) => setForm({ ...form, team: v })} /></div>
              <div className="field"><label>Branch</label><Select options={[...BRANCHES.map((b) => String(b))]} value={form.branch} onChange={(v) => setForm({ ...form, branch: v })} /></div>
            </div>
          </div>
        )}
      </Modal>
    </Page>
  );
}
