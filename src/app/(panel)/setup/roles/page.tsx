"use client";

import { useState } from "react";
import { ArrowUpIcon, CheckIcon, EyeIcon, PencilIcon, PlusIcon, Trash2Icon, UsersIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Card, Note } from "@/components/ui";
import { Drawer, Modal, Toggle, useToast } from "@/components/interactive";
import { ACCESS_LABEL, PERMISSIONS, ROLE_COLORS, orderedRoles, possibleManagers, saveTeam, useTeam, type Access, type RoleDef } from "@/lib/team";
import { Select } from "@/components/select";

const EMPTY: RoleDef = { id: "", name: "", color: ROLE_COLORS[4], reportsTo: "team-leader", access: "own", perms: [] };
const EXAMPLES = ["Sales Manager", "Telecaller", "Field Executive", "Senior Agent", "Counsellor", "Quality Checker"];

export default function Roles() {
  const toast = useToast();
  const { roles, members } = useTeam();
  const [edit, setEdit] = useState<RoleDef | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [del, setDel] = useState<RoleDef | null>(null);

  const count = (id: string) => members.filter((m) => m.roleId === id && m.active).length;
  const name = (id: string | null) => roles.find((r) => r.id === id)?.name ?? "—";
  const list = orderedRoles(roles);

  const openNew = (preset = "") => { setIsNew(true); setEdit({ ...EMPTY, name: preset, reportsTo: roles.some((r) => r.id === "team-leader") ? "team-leader" : "admin" }); };
  const save = () => {
    if (!edit || !edit.name.trim()) return;
    if (isNew) {
      const id = edit.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString(36).slice(-3);
      saveTeam({ roles: [...roles, { ...edit, id, name: edit.name.trim() }] });
      toast({ title: `Role “${edit.name.trim()}” added`, sub: `Reports to ${name(edit.reportsTo)} · you can now invite people with this role` });
    } else {
      saveTeam({ roles: roles.map((r) => (r.id === edit.id ? { ...edit, name: edit.name.trim() } : r)) });
      toast({ title: `Role “${edit.name.trim()}” saved` });
    }
    setEdit(null);
  };
  const remove = (r: RoleDef) => {
    // roles that reported to it move up to its manager
    saveTeam({ roles: roles.filter((x) => x.id !== r.id).map((x) => (x.reportsTo === r.id ? { ...x, reportsTo: r.reportsTo } : x)) });
    toast({ title: `Role “${r.name}” deleted` });
    setDel(null);
  };
  const set = (patch: Partial<RoleDef>) => edit && setEdit({ ...edit, ...patch });

  return (
    <Page title="Roles & Hierarchy" crumb="Acme Realty / Setup / Roles"
      actions={<button className="btn primary sm" onClick={() => openNew()}><PlusIcon size={14} /> Add role</button>}>
      <div className="muted" style={{ marginTop: -6 }}>Make any role your company needs, choose who it reports to, and what it can see. Just like call statuses.</div>

      <div className="grid main-side" style={{ alignItems: "start" }}>
        {/* Role list in hierarchy order */}
        <Card title="Your roles" sub="top to bottom = who reports to whom" flush>
          {list.map(({ role: r, depth }) => (
            <div key={r.id} className="list-row" style={{ padding: "12px 16px", paddingLeft: 16 + depth * 28 }}>
              {depth > 0 && <span className="muted" style={{ marginLeft: -18, width: 14 }}>└</span>}
              <span style={{ width: 12, height: 12, borderRadius: 4, background: r.color, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{r.name}</b>
                <div className="xs muted row" style={{ gap: 10, marginTop: 2 }}>
                  {r.reportsTo ? <span className="row" style={{ gap: 3 }}><ArrowUpIcon size={11} /> Reports to {name(r.reportsTo)}</span> : <span>Top of company</span>}
                  <span className="row" style={{ gap: 3 }}><EyeIcon size={11} /> {ACCESS_LABEL[r.access]}</span>
                </div>
              </div>
              <span className="row small muted" style={{ gap: 4 }}><UsersIcon size={13} /> {count(r.id)}</span>
              <button className="btn xs" onClick={() => { setIsNew(false); setEdit(r); }}><PencilIcon size={12} /> Edit</button>
              {!r.locked && <button className="btn xs ghost" title="Delete role" onClick={() => setDel(r)}><Trash2Icon size={13} /></button>}
            </div>
          ))}
        </Card>

        <div className="col">
          <Card title="Quick add">
            <div className="small muted" style={{ marginBottom: 8 }}>Common roles. Click one to start:</div>
            <div className="row" style={{ gap: 6 }}>
              {EXAMPLES.filter((e) => !roles.some((r) => r.name.toLowerCase() === e.toLowerCase())).map((e) => <button key={e} className="chip" onClick={() => openNew(e)}><PlusIcon size={12} /> {e}</button>)}
            </div>
          </Card>
          <Note tone="blue">
            <b>How it works</b><br />
            • A manager sees the leads of everyone below them.<br />
            • When you invite someone, you pick their role and their manager.<br />
            • Change a role here and it changes for everyone with that role.
          </Note>
        </div>
      </div>

      {/* Add / edit */}
      <Drawer open={!!edit} onClose={() => setEdit(null)} title={isNew ? "Add role" : `Edit ${edit?.name}`} sub={isNew ? "Give it a name, then choose its place and access" : `${count(edit?.id ?? "")} people have this role`}
        footer={<><button className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn primary" disabled={!edit?.name.trim()} onClick={save}><CheckIcon size={14} /> {isNew ? "Add role" : "Save"}</button></>}>
        {edit && (
          <div className="col" style={{ gap: 18 }}>
            <div className="field">
              <label>1. Role name</label>
              <input className="input" autoFocus value={edit.name} disabled={edit.locked} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Sales Manager" />
              <div className="row mt8" style={{ gap: 6 }}>
                {ROLE_COLORS.map((c) => <button key={c} onClick={() => set({ color: c })} style={{ width: 24, height: 24, borderRadius: 7, background: c, border: edit.color === c ? "3px solid #111" : 0, cursor: "pointer" }} />)}
              </div>
            </div>

            {!edit.locked && (
              <div className="field">
                <label>2. Reports to</label>
                <Select options={[...possibleManagers(roles, isNew ? null : edit.id).map((r) => ({ value: String(r.id), label: String(r.name) }))]} value={edit.reportsTo ?? ""} onChange={(v) => set({ reportsTo: v || null })} />
                <div className="xs muted">Their manager will see their leads and calls.</div>
              </div>
            )}

            <div className="field">
              <label>{edit.locked ? "Can see" : "3. Can see"}</label>
              <div className="col" style={{ gap: 8 }}>
                {(Object.keys(ACCESS_LABEL) as Access[]).map((a) => (
                  <label key={a} className="card row" style={{ cursor: edit.locked ? "default" : "pointer", padding: 10, gap: 10, borderWidth: 2, borderColor: edit.access === a ? "var(--primary)" : "var(--line)", background: edit.access === a ? "#eef2ff" : "#fff" }}>
                    <input type="radio" name="access" checked={edit.access === a} disabled={edit.locked} onChange={() => set({ access: a })} />
                    <div><b className="small">{ACCESS_LABEL[a]}</b><div className="xs muted">{a === "own" ? "Good for agents & telecallers" : a === "team" ? "Everyone who reports to them" : "Every lead in the company"}</div></div>
                  </label>
                ))}
              </div>
            </div>

            <div className="field">
              <label>{edit.locked ? "Can do" : "4. Can do"}</label>
              {PERMISSIONS.map((p) => (
                <div key={p.id} className="toggle-row">
                  {edit.locked ? <CheckIcon size={16} color="var(--green)" /> : <Toggle on={edit.perms.includes(p.id)} onChange={(v) => set({ perms: v ? [...edit.perms, p.id] : edit.perms.filter((x) => x !== p.id) })} />}
                  <div><b className="small">{p.label}</b><div className="xs muted">{p.hint}</div></div>
                </div>
              ))}
              <div className="xs muted">Everyone can call, update, WhatsApp and email their own leads.</div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Delete */}
      <Modal open={!!del} onClose={() => setDel(null)} size="sm" title={`Delete “${del?.name}”?`}
        footer={<><button className="btn" onClick={() => setDel(null)}>Cancel</button><button className="btn danger" disabled={!!del && count(del.id) > 0} onClick={() => del && remove(del)}>Delete role</button></>}>
        {del && count(del.id) > 0 ? (
          <Note><b>{count(del.id)} people</b> still have this role. Change their role in <b>Users</b> first.</Note>
        ) : (
          <div className="small">Roles that reported to <b>{del?.name}</b> will report to <b>{name(del?.reportsTo ?? null)}</b> instead.</div>
        )}
      </Modal>

    </Page>
  );
}
