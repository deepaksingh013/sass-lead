"use client";

import { useState } from "react";
import { CalendarClockIcon, EyeIcon, GripVerticalIcon, LockIcon, HashIcon, ListIcon, PlusIcon, RotateCcwIcon, ToggleLeftIcon, Trash2Icon, TypeIcon, XIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Card } from "@/components/ui";
import { Modal, Toggle, useToast } from "@/components/interactive";
import { FieldInput, StatusIcon } from "@/components/status-fields";
import { isFixedStatus, newField, resetStatusConfig, saveStatusConfig, useStatusConfig, type FieldType, type StatusDef, type StatusField } from "@/lib/status-config";

const COLORS = ["#2563eb", "#7c3aed", "#16a34a", "#a16207", "#c2410c", "#b91c1c", "#0d9488", "#db2777"];
const ICONS = ["thumbs-up", "thumbs-down", "phone-forwarded", "phone-off", "pause", "calendar", "map-pin", "file-check", "star", "tag"];

const FIELD_BUTTONS: { type: FieldType; icon: typeof ListIcon; label: string; example: string }[] = [
  { type: "datetime", icon: CalendarClockIcon, label: "A date", example: "When to call back" },
  { type: "choice", icon: ListIcon, label: "Pick one", example: "Reason, course…" },
  { type: "yesno", icon: ToggleLeftIcon, label: "Yes / No", example: "Docs received?" },
  { type: "text", icon: TypeIcon, label: "Text", example: "Location" },
  { type: "number", icon: HashIcon, label: "Number", example: "Family size" },
];
const TYPE_NAME: Record<FieldType, string> = { datetime: "Date", choice: "Pick one", yesno: "Yes / No", text: "Text", number: "Number" };

/** Starting points for a new status, so the client never starts from a blank form. */
const STARTERS: { label: string; hint: string; type: StatusDef["type"]; icon: string; fields: () => StatusField[] }[] = [
  { label: "Ask for a follow-up date", hint: "e.g. Call Back, Site Visit", type: "Follow-up", icon: "calendar", fields: () => [newField("datetime")] },
  { label: "Ask for a reason", hint: "e.g. Not Interested", type: "Closed – lost", icon: "thumbs-down", fields: () => [{ ...newField("choice"), label: "Why?", required: true, options: ["Reason 1", "Reason 2", "Other"] }] },
  { label: "Ask a yes / no question", hint: "e.g. Docs Collected", type: "Open", icon: "file-check", fields: () => [{ ...newField("yesno"), label: "Done?", required: true }] },
  { label: "Nothing extra", hint: "just the note", type: "Open", icon: "tag", fields: () => [] },
];

const ENDS: { value: StatusDef["type"]; label: string }[] = [
  { value: "Follow-up", label: "No, keep following up" },
  { value: "Closed – won", label: "Yes, deal won" },
  { value: "Closed – lost", label: "Yes, lead lost" },
];

export default function Statuses() {
  const toast = useToast();
  const cfg = useStatusConfig();
  const list = cfg.statuses;
  const [selId, setSelId] = useState(list.find((s) => s.id === "interested")?.id ?? list[0]?.id);
  const [drag, setDrag] = useState<number | null>(null);
  const [del, setDel] = useState<StatusDef | null>(null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [starter, setStarter] = useState(0);
  const [preview, setPreview] = useState<Record<string, string>>({});
  const [noteDraft, setNoteDraft] = useState("");

  const sel = list.find((s) => s.id === selId);
  const setList = (statuses: StatusDef[]) => saveStatusConfig({ statuses });
  const update = (patch: Partial<StatusDef>) => sel && setList(list.map((s) => (s.id === sel.id ? { ...s, ...patch } : s)));
  const setField = (id: string, patch: Partial<StatusField>) => sel && update({ fields: sel.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const choose = (id: string) => { setSelId(id); setPreview({}); };

  const create = () => {
    const st = STARTERS[starter];
    const id = `s-${Date.now().toString(36)}`;
    const color = COLORS[list.length % COLORS.length];
    setList([...list, { id, name: newName.trim(), color, icon: st.icon, hint: "", type: st.type, active: true, tab: true, fields: st.fields() }]);
    choose(id); setAdding(false); setNewName(""); setStarter(0);
    toast({ title: `“${newName.trim()}” added`, sub: "Telecallers can use it now" });
  };
  const remove = (s: StatusDef) => {
    const rest = list.filter((x) => x.id !== s.id);
    setList(rest); choose(rest[0]?.id); setDel(null);
    toast({ title: `“${s.name}” deleted` });
  };
  const addNote = () => { if (!noteDraft.trim()) return; saveStatusConfig({ quickNotes: [...cfg.quickNotes, noteDraft.trim()] }); setNoteDraft(""); };

  return (
    <Page title="Call Statuses" crumb="Acme Realty / Setup / Statuses"
      actions={<><button className="btn sm ghost" title="Go back to the default statuses" onClick={() => { resetStatusConfig(); choose("interested"); toast({ title: "Statuses reset to default" }); }}><RotateCcwIcon size={14} /> Reset</button><button className="btn primary sm" onClick={() => setAdding(true)}><PlusIcon size={14} /> Add status</button></>}>

      <div className="grid" style={{ gridTemplateColumns: "260px minmax(0,1fr)", alignItems: "start" }}>
        {/* ── list ── */}
        <div className="col">
          <Card flush>
            {list.map((s, i) => (
              <div key={s.id} draggable={!isFixedStatus(s.id)} onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()}
                onDrop={() => { if (drag == null || isFixedStatus(s.id)) return; const l = [...list]; const [m] = l.splice(drag, 1); l.splice(i, 0, m); setList(l); setDrag(null); }}
                onClick={() => choose(s.id)}
                className="row nowrap" style={{ gap: 10, padding: "10px 12px", cursor: "pointer", borderBottom: "1px solid var(--line-2)", background: s.id === selId ? "#eef2ff" : undefined, borderLeft: `3px solid ${s.id === selId ? s.color : "transparent"}`, opacity: s.active ? 1 : 0.45 }}>
                <span style={{ width: 28, height: 28, borderRadius: 8, background: `${s.color}18`, color: s.color, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><StatusIcon name={s.icon} size={15} /></span>
                <b className="small" style={{ flex: 1 }}>{s.name}</b>
                {s.fields.length > 0 && <span className="xs muted">{s.fields.length} ask</span>}
                {isFixedStatus(s.id) ? <LockIcon size={13} color="#94a3b8" aria-label="Fixed" /> : <GripVerticalIcon size={14} color="#cbd5e1" style={{ cursor: "grab" }} />}
              </div>
            ))}
            <button className="link small row" style={{ gap: 6, padding: 12 }} onClick={() => setAdding(true)}><PlusIcon size={14} /> Add status</button>
          </Card>
          <div className="xs muted" style={{ padding: "0 4px" }}>Drag to change the order. This is also the order of the tabs in All Leads. <b>All</b> and <b>New</b> always come first and can&apos;t be turned off.</div>
        </div>

        {/* ── editor ── */}
        {sel ? (
          <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 340px", alignItems: "start" }}>
            <div className="card col" style={{ gap: 22 }}>
              <div className="row">
                <span style={{ width: 40, height: 40, borderRadius: 12, background: sel.color, color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><StatusIcon name={sel.icon} size={20} /></span>
                <b style={{ fontSize: 18 }}>{sel.name || "Untitled"}</b>
                {isFixedStatus(sel.id)
                  ? <span className="row ml-auto small muted" style={{ gap: 6 }}><LockIcon size={14} /> Always on · every new lead starts here</span>
                  : <span className="row ml-auto small muted" style={{ gap: 8 }}>{sel.active ? "In use" : "Hidden"} <Toggle on={sel.active} onChange={(v) => update({ active: v })} /></span>}
              </div>

              {/* 1 */}
              <Section n={1} title="Name">
                <div className="grid g2">
                  <input className="input" value={sel.name} onChange={(e) => update({ name: e.target.value })} placeholder="Status name" />
                  <input className="input" value={sel.hint} onChange={(e) => update({ hint: e.target.value })} placeholder="Meaning, e.g. Wants to buy" />
                </div>
              </Section>

              {/* 2 */}
              <Section n={2} title="Look">
                <div className="row" style={{ gap: 6 }}>
                  {COLORS.map((c) => <button key={c} aria-label="colour" onClick={() => update({ color: c })} style={{ width: 26, height: 26, borderRadius: "50%", background: c, cursor: "pointer", border: 0, boxShadow: sel.color === c ? `0 0 0 3px #fff, 0 0 0 5px ${c}` : "none" }} />)}
                  <span style={{ width: 1, height: 24, background: "var(--line)", margin: "0 6px" }} />
                  {ICONS.map((k) => (
                    <button key={k} aria-label={k} onClick={() => update({ icon: k })} style={{ width: 30, height: 30, borderRadius: 8, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", border: 0, background: sel.icon === k ? `${sel.color}22` : "transparent", color: sel.icon === k ? sel.color : "#94a3b8" }}><StatusIcon name={k} size={17} /></button>
                  ))}
                </div>
              </Section>

              {/* 3 */}
              <Section n={3} title="What should the telecaller fill?">
                <div className="col" style={{ gap: 8 }}>
                  {sel.fields.map((f) => (
                    <div key={f.id} style={{ border: "1px solid var(--line)", borderRadius: 12, padding: 10 }}>
                      <div className="row nowrap" style={{ gap: 8 }}>
                        <span className="badge t-blue" style={{ minWidth: 68, justifyContent: "center" }}>{TYPE_NAME[f.type]}</span>
                        <input className="input" value={f.label} onChange={(e) => setField(f.id, { label: e.target.value })} placeholder="Question" style={{ padding: "6px 10px" }} />
                        <span className="row nowrap xs muted" style={{ gap: 6 }}>Required <Toggle on={f.required} onChange={(v) => setField(f.id, { required: v })} /></span>
                        <button className="btn xs ghost" aria-label="Remove" onClick={() => update({ fields: sel.fields.filter((x) => x.id !== f.id) })}><Trash2Icon size={14} /></button>
                      </div>
                      {f.type === "choice" && <Options field={f} onChange={(options) => setField(f.id, { options })} />}
                    </div>
                  ))}
                  {sel.fields.length === 0 && <div className="small muted">Nothing extra. Telecallers just pick the status (and can add a note).</div>}
                </div>
                <div className="grid mt12" style={{ gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
                  {FIELD_BUTTONS.map((b) => (
                    <button key={b.type} onClick={() => update({ fields: [...sel.fields, newField(b.type)] })}
                      style={{ border: "1px dashed #c7d2fe", background: "#f8faff", borderRadius: 12, padding: "10px 6px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                      <b.icon size={18} color="var(--primary)" />
                      <b className="xs">+ {b.label}</b>
                      <span className="xs muted" style={{ fontSize: 10.5 }}>{b.example}</span>
                    </button>
                  ))}
                </div>
              </Section>

              {/* 4 */}
              <Section n={4} title="Does this status close the lead?">
                <div className="row" style={{ gap: 6 }}>
                  {ENDS.map((e) => <button key={e.value} className={`chip ${(sel.type === e.value || (e.value === "Follow-up" && sel.type === "Open")) ? "on" : ""}`} style={{ padding: "7px 12px" }} onClick={() => update({ type: e.value })}>{e.label}</button>)}
                </div>
              </Section>

              {/* 5 */}
              <Section n={5} title="Show as a tab in All Leads?">
                {isFixedStatus(sel.id) ? (
                  <div className="small muted row" style={{ gap: 6 }}><LockIcon size={13} /> Always shown. The <b>All</b> and <b>New</b> tabs are fixed.</div>
                ) : (
                  <div className="row" style={{ gap: 10 }}>
                    <Toggle on={!!sel.tab && sel.active} onChange={(v) => update({ tab: v })} />
                    <span className="small">{!sel.active ? "Turn the status on first" : sel.tab ? "Shown as a tab" : "Not shown as a tab"}</span>
                  </div>
                )}
              </Section>

              {!isFixedStatus(sel.id) && <button className="btn sm ghost" style={{ color: "var(--red)", alignSelf: "flex-start" }} onClick={() => setDel(sel)}><Trash2Icon size={13} /> Delete this status</button>}
            </div>

            {/* preview + quick notes */}
            <div className="col" style={{ position: "sticky", top: 12 }}>
              <Card title={<span className="row" style={{ gap: 6 }}><EyeIcon size={15} /> Telecaller sees</span>}>
                <div className="row" style={{ gap: 10, padding: "10px 12px", borderRadius: 12, border: `2px solid ${sel.color}`, background: `${sel.color}12` }}>
                  <span style={{ width: 32, height: 32, borderRadius: 10, background: sel.color, color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><StatusIcon name={sel.icon} size={17} /></span>
                  <div><b className="small" style={{ color: sel.color }}>{sel.name || "Untitled"}</b>{sel.hint && <div className="xs muted">{sel.hint}</div>}</div>
                </div>
                <div className="col mt12" style={{ gap: 12 }}>
                  {sel.fields.map((f) => (
                    <div key={f.id}>
                      <div className="small b" style={{ marginBottom: 6 }}>{f.label || "Question"} {!f.required && <span className="xs muted" style={{ fontWeight: 400 }}>(optional)</span>}</div>
                      <FieldInput field={f} value={preview[f.id] ?? ""} onChange={(v) => setPreview({ ...preview, [f.id]: v })} />
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="Quick notes" sub="one-tap notes for every status">
                <div className="row" style={{ gap: 6 }}>
                  {cfg.quickNotes.map((q) => (
                    <span key={q} className="chip" style={{ cursor: "default" }}>{q}
                      <button className="link" aria-label="Remove" style={{ display: "inline-flex" }} onClick={() => saveStatusConfig({ quickNotes: cfg.quickNotes.filter((x) => x !== q) })}><XIcon size={12} /></button>
                    </span>
                  ))}
                </div>
                <div className="row nowrap mt8" style={{ gap: 6 }}>
                  <input className="input" value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addNote()} placeholder="Add a quick note" />
                  <button className="btn sm" disabled={!noteDraft.trim()} onClick={addNote}>Add</button>
                </div>
              </Card>
            </div>
          </div>
        ) : <Card><div className="muted small">Add a status to start.</div></Card>}
      </div>

      {/* add status */}
      <Modal open={adding} onClose={() => setAdding(false)} size="sm" title="Add status"
        footer={<><button className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn primary" disabled={!newName.trim()} onClick={create}>Add status</button></>}>
        <div className="col" style={{ gap: 14 }}>
          <div className="field"><label>Status name</label><input className="input" autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && newName.trim() && create()} placeholder="e.g. Site Visit Done" /></div>
          <div className="field">
            <label>When a telecaller picks it…</label>
            <div className="col" style={{ gap: 6 }}>
              {STARTERS.map((st, i) => (
                <label key={st.label} className="row" style={{ gap: 10, padding: "9px 12px", borderRadius: 10, cursor: "pointer", border: `2px solid ${starter === i ? "var(--primary)" : "var(--line)"}`, background: starter === i ? "#eef2ff" : "#fff" }}>
                  <input type="radio" name="starter" checked={starter === i} onChange={() => setStarter(i)} />
                  <div><b className="small">{st.label}</b><div className="xs muted">{st.hint}</div></div>
                </label>
              ))}
            </div>
            <div className="xs muted">You can change everything after.</div>
          </div>
        </div>
      </Modal>

      <Modal open={!!del} onClose={() => setDel(null)} size="sm" title={`Delete “${del?.name}”?`}
        footer={<><button className="btn" onClick={() => setDel(null)}>Cancel</button><button className="btn danger" onClick={() => del && remove(del)}>Delete</button></>}>
        <div className="small">Leads that had this status keep it in their history. Tip: you can also just switch it to <b>Hidden</b>.</div>
      </Modal>
    </Page>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="row" style={{ gap: 8, marginBottom: 10 }}>
        <span style={{ width: 22, height: 22, borderRadius: "50%", background: "var(--primary-soft)", color: "var(--primary)", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{n}</span>
        <b style={{ fontSize: 14 }}>{title}</b>
      </div>
      {children}
    </div>
  );
}

function Options({ field, onChange }: { field: StatusField; onChange: (o: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const opts = field.options ?? [];
  const add = () => { if (draft.trim() && !opts.includes(draft.trim())) onChange([...opts, draft.trim()]); setDraft(""); };
  return (
    <div className="row mt8" style={{ gap: 6, paddingLeft: 76 }}>
      {opts.map((o) => (
        <span key={o} className="chip" style={{ cursor: "default" }}>{o}
          <button className="link" aria-label="Remove option" style={{ display: "inline-flex" }} onClick={() => onChange(opts.filter((x) => x !== o))}><XIcon size={11} /></button>
        </span>
      ))}
      <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} onBlur={add} placeholder="+ add option" className="chip" style={{ width: 110, outline: 0 }} />
    </div>
  );
}
