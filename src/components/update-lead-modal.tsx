"use client";

import { useMemo, useState } from "react";
import { AlertCircleIcon, CheckCircle2Icon, CheckIcon, ClipboardListIcon, MailIcon, PhoneCallIcon, MapPinIcon, MessageCircleIcon, MicIcon, PhoneIcon, PlayIcon, UserIcon } from "lucide-react";
import { Avatar, StatusBadge } from "./ui";
import { Modal, Toggle, useToast } from "./interactive";
import { Select } from "./select";
import { FieldInput, StatusIcon, prettyDate, useQuickTimes } from "./status-fields";
import { useStatusConfig } from "@/lib/status-config";
import { INDIAN_STATES, isPincode, locationOf, saveExtra, saveLeadCols, stateFromPincode, useLeadCols } from "@/lib/lead-fields";
import { CustomFieldInput } from "./custom-fields";
import { LEAD_EMAILS, type Lead } from "@/lib/data";

export type LeadDetails = { name: string; email: string; pincode: string; state: string };
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

/**
 * Update popup for telecallers, in two simple tabs:
 *  • Call update — what happened on the call (statuses and their questions come from Setup → Call Statuses)
 *  • Customer details — fill what the form did not send (shown as "Missing"), or correct it; includes the client's own fields
 * Details can be saved on their own, without changing the status.
 */
export function UpdateLeadModal({ lead, campaign, onClose, onSave }: {
  lead: Lead; campaign: string; onClose: () => void;
  onSave: (status: string, details?: LeadDetails) => void;
}) {
  const toast = useToast();
  const { statuses: all, quickNotes, whatsappOnFollowUp } = useStatusConfig();
  const statuses = all.filter((x) => x.active);
  const times = useQuickTimes();
  const cols = useLeadCols();

  // ---- customer details (what we have now) ----
  const start = useMemo<LeadDetails>(() => {
    const place = locationOf(cols, lead.id);
    return { name: lead.name, email: LEAD_EMAILS[lead.id] ?? "", pincode: place.pincode, state: place.state };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [d, setD] = useState<LeadDetails>(start);
  const [autoState, setAutoState] = useState(false);
  const [stateByHand, setStateByHand] = useState(false);
  const [tab, setTab] = useState<"call" | "details">("call");
  // the client's own fields (Budget, Address…)
  const startExtra = useMemo(() => ({ ...cols.extra[lead.id] }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [extra, setExtra] = useState<Record<string, string>>(startExtra);
  const extraChanged = cols.custom.filter((f) => (extra[f.id] ?? "").trim() !== (startExtra[f.id] ?? ""));
  const changed = [...(Object.keys(start) as (keyof LeadDetails)[]).filter((k) => d[k].trim() !== start[k]), ...extraChanged.map((f) => f.id)];
  const badEmail = !!d.email && !isEmail(d.email);
  const badPin = !!d.pincode && !isPincode(d.pincode);
  const badName = d.name.trim().length < 2;
  const detailsOk = !badEmail && !badPin && !badName;
  const stillMissing = (["email", "pincode", "state"] as const).filter((k) => !d[k].trim()).length + cols.custom.filter((f) => !(extra[f.id] ?? "").trim()).length;

  const setPincode = (v: string) => {
    const pin = v.replace(/\D/g, "").slice(0, 6);
    const st = stateFromPincode(pin);
    // State follows the pincode, unless the agent picked State by hand
    if (st && !stateByHand) { setD({ ...d, pincode: pin, state: st }); setAutoState(true); }
    else setD({ ...d, pincode: pin });
  };

  // ---- call result ----
  const [status, setStatus] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [whatsapp, setWhatsapp] = useState(whatsappOnFollowUp);
  const s = statuses.find((x) => x.id === status);
  const fields = s?.fields ?? [];
  const missingAns = fields.filter((f) => f.required && !values[f.id]);
  const dateField = fields.find((f) => f.type === "datetime");
  const pick = (id: string) => {
    if (status === id) { setStatus(null); setValues({}); return; }
    setStatus(id);
    const st = statuses.find((x) => x.id === id);
    setValues(Object.fromEntries((st?.fields ?? []).filter((f) => f.type === "datetime").map((f) => [f.id, times[2].value])));
  };
  const addNote = (t: string) => setNote((n) => (n.includes(t) ? n : n ? `${n}, ${t.toLowerCase()}` : t));

  // can save: a status with its required answers, or just corrected details
  const ready = detailsOk && (s ? missingAns.length === 0 : changed.length > 0);
  const summary = !detailsOk ? "Fix the highlighted detail"
    : s && missingAns.length ? `${s.name} · fill “${missingAns[0].label}”`
    : !s && !changed.length ? "Pick what happened, or fill the missing details"
    : [s?.name, ...(s ? fields.filter((f) => values[f.id]).slice(0, 1).map((f) => (f.type === "datetime" ? `next call ${prettyDate(values[f.id])}` : values[f.id])) : []),
      changed.length ? `${changed.length} detail${changed.length > 1 ? "s" : ""} updated` : ""].filter(Boolean).join(" · ");

  const save = () => {
    const det = { name: d.name.trim(), email: d.email.trim(), pincode: d.pincode, state: d.state };
    if (det.email) LEAD_EMAILS[lead.id] = det.email;
    if (changed.some((k) => k === "pincode" || k === "state")) saveLeadCols({ values: { ...cols.values, [lead.id]: { pincode: det.pincode, state: det.state } } });
    if (extraChanged.length) saveExtra(lead.id, Object.fromEntries(extraChanged.map((f) => [f.id, (extra[f.id] ?? "").trim()])));
    onSave(status ?? lead.status, det);
  };

  return (
    <Modal open onClose={onClose} title="Update lead" sub="What happened on the call, and the customer's details"
      footer={<>
        <span className="small" style={{ color: ready ? "var(--ink)" : "var(--muted)", fontWeight: ready ? 600 : 400 }}>{summary}</span>
        <button className="btn ml-auto" onClick={onClose}>Cancel</button>
        <button className="btn primary" style={{ padding: "9px 18px" }} disabled={!ready} onClick={save}><CheckIcon size={16} /> Save</button>
      </>}>

      {/* Who */}
      <div className="row nowrap" style={{ gap: 12, padding: 12, borderRadius: 12, background: "#f8fafc", border: "1px solid var(--line)" }}>
        <Avatar name={d.name || lead.name} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="row nowrap" style={{ gap: 8 }}><b style={{ fontSize: 15 }}>{d.name || lead.name}</b><StatusBadge id={lead.status} /></div>
          <div className="xs muted">+91 {lead.mobile} · {campaign}</div>
        </div>
        <button className="btn sm green" title="WhatsApp" aria-label="WhatsApp" onClick={() => toast({ title: `WhatsApp opened for ${lead.name}` })}><MessageCircleIcon size={15} /></button>
        {lead.recordings > 0 && <button className="btn sm soft" title="Play last call" onClick={() => toast({ title: "Playing last call (2:48)" })}><PlayIcon size={15} /> {lead.recordings}</button>}
      </div>

      {/* Two tabs */}
      <div className="ud-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "call"} className={`ud-tab ${tab === "call" ? "on" : ""}`} onClick={() => setTab("call")}>
          <PhoneCallIcon size={15} /> Call update {s && <span className="ud-pill ok"><CheckIcon size={11} /> {s.name}</span>}
        </button>
        <button role="tab" aria-selected={tab === "details"} className={`ud-tab ${tab === "details" ? "on" : ""}`} onClick={() => setTab("details")}>
          <ClipboardListIcon size={15} /> Customer details
          {stillMissing > 0 ? <span className="ud-pill warn"><AlertCircleIcon size={11} /> {stillMissing} missing</span> : <span className="ud-pill ok"><CheckCircle2Icon size={11} /> Complete</span>}
          {changed.length > 0 && <span className="ud-pill edit">{changed.length} changed</span>}
        </button>
      </div>

      {tab === "details" ? (
        <div className="ud-grid" style={{ padding: 0 }}>
          <Detail label="Name" icon={<UserIcon size={14} />} missing={false} error={badName ? "Enter the customer's name" : ""}>
            <input className="input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
          </Detail>
          <Detail label="Email" icon={<MailIcon size={14} />} missing={!d.email} error={badEmail ? "Check the email" : ""}>
            <input className="input" type="email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value.trim() })} placeholder="name@gmail.com" />
          </Detail>
          <Detail label="Pincode" icon={<MapPinIcon size={14} />} missing={!d.pincode} error={badPin ? "Enter a 6-digit pincode" : ""}>
            <input className="input" inputMode="numeric" value={d.pincode} onChange={(e) => setPincode(e.target.value)} placeholder="400069" />
          </Detail>
          <Detail label="State" icon={<MapPinIcon size={14} />} missing={!d.state} hint={autoState && d.state ? "Filled from pincode" : ""}>
            <Select value={d.state} onChange={(v) => { setD({ ...d, state: v }); setAutoState(false); setStateByHand(true); }} options={[{ value: "", label: "Choose state…" }, ...INDIAN_STATES]} />
          </Detail>
          {cols.custom.map((f) => (
            <Detail key={f.id} label={f.label} icon={<ClipboardListIcon size={14} />} missing={!(extra[f.id] ?? "").trim()}>
              <CustomFieldInput field={f} value={extra[f.id] ?? ""} onChange={(v) => setExtra({ ...extra, [f.id]: v })} />
            </Detail>
          ))}
        </div>
      ) : (<>
      {/* 1 · Status */}
      <div>
        <Step n={1} title="What happened on the call?" optional={changed.length > 0 && !s} />
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
          {statuses.map((x) => {
            const on = status === x.id;
            return (
              <button key={x.id} type="button" onClick={() => pick(x.id)} aria-pressed={on}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 11px", borderRadius: 12, cursor: "pointer", textAlign: "left", border: `2px solid ${on ? x.color : "var(--line)"}`, background: on ? `${x.color}12` : "#fff", transition: ".12s" }}>
                <span style={{ width: 32, height: 32, borderRadius: 10, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, background: on ? x.color : `${x.color}18`, color: on ? "#fff" : x.color }}>
                  <StatusIcon name={x.icon} size={17} />
                </span>
                <span style={{ minWidth: 0 }}>
                  <b className="small" style={{ display: "block", color: on ? x.color : "var(--ink)" }}>{x.name}</b>
                  {x.hint && <span className="xs muted">{x.hint}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2..n · questions for the chosen status */}
      {fields.map((f, i) => (
        <div key={f.id}>
          <Step n={i + 2} title={f.label} optional={!f.required} />
          <FieldInput field={f} value={values[f.id] ?? ""} onChange={(v) => setValues({ ...values, [f.id]: v })} />
        </div>
      ))}

      {/* Note */}
      {s && (
        <div>
          <Step n={fields.length + 2} title="Note" optional />
          <div className="row nowrap" style={{ gap: 6 }}>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did the customer say?" />
            <button className="btn" title="Speak your note" aria-label="Speak your note" onClick={() => { addNote("Customer asked to call after 24th"); toast({ title: "Note added from voice" }); }}><MicIcon size={16} /></button>
          </div>
          {quickNotes.length > 0 && (
            <div className="row mt8" style={{ gap: 6 }}>
              {quickNotes.map((q) => <button key={q} className="chip" style={{ fontSize: 12 }} onClick={() => addNote(q)}>+ {q}</button>)}
            </div>
          )}
          {dateField && (
            <div className="toggle-row mt8" style={{ borderTop: 0 }}>
              <Toggle on={whatsapp} onChange={setWhatsapp} />
              <div className="small"><MessageCircleIcon size={14} style={{ verticalAlign: -2, color: "var(--green)" }} /> Send WhatsApp to customer with the call-back time</div>
            </div>
          )}
        </div>
      )}

      {stillMissing > 0 && (
        <button type="button" className="ud-nudge" onClick={() => setTab("details")}>
          <AlertCircleIcon size={15} /> {stillMissing} customer detail{stillMissing > 1 ? "s are" : " is"} missing. Ask on the call and fill them in <b>Customer details →</b>
        </button>
      )}
      </>)}

    </Modal>
  );
}

function Detail({ label, icon, missing, error, hint, children }: { label: string; icon: React.ReactNode; missing: boolean; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className={`field ud-field ${missing ? "missing" : ""} ${error ? "bad" : ""}`}>
      <label className="row nowrap" style={{ gap: 5 }}>{icon}{label}{missing && <span className="ud-miss">Missing</span>}</label>
      {children}
      {error ? <div className="xs" style={{ color: "var(--red)" }}>{error}</div> : hint ? <div className="xs" style={{ color: "var(--green)" }}>✓ {hint}</div> : null}
    </div>
  );
}

function Step({ n, title, optional }: { n: number; title: string; optional?: boolean }) {
  return (
    <div className="row" style={{ gap: 8, marginBottom: 8 }}>
      <span style={{ width: 22, height: 22, borderRadius: "50%", background: "var(--primary)", color: "#fff", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{n}</span>
      <b style={{ fontSize: 14 }}>{title}</b>
      {optional && <span className="xs muted">(optional)</span>}
    </div>
  );
}
