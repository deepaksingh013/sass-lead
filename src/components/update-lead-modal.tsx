"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertCircleIcon, CheckCircle2Icon, CheckIcon, ClipboardListIcon, MailIcon, PhoneCallIcon, MapPinIcon, MicIcon, PlayIcon, PlusIcon, ChevronDownIcon, Settings2Icon, UserIcon } from "lucide-react";
import { WhatsAppIcon } from "./icons";
import { Avatar } from "./ui";
import { Modal, Toggle, useToast } from "./interactive";
import { Select } from "./select";
import { FieldInput, StatusIcon, StatusPill, prettyDate, useQuickTimes } from "./status-fields";
import { useStatusConfig } from "@/lib/status-config";
import { ADDRESS, INDIAN_STATES, fieldValue, isPincode, sectionsOf, locationOf, saveExtra, saveLeadCols, stateFromPincode, useLeadCols } from "@/lib/lead-fields";
import { badValue, cleanValue, isFilled } from "@/lib/field-types";
import { followUpFrom, followUps, setFollowUp } from "@/lib/follow-ups";
import { keepFiles } from "@/lib/lead-files";
import { CustomFieldInput, NewFieldForm, isWide } from "./custom-fields";
import { useUser } from "./shell";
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
  const user = useUser();
  const canAddField = user?.role === "admin" || user?.role === "tl";
  const [making, setMaking] = useState(false);
  // the client's own fields that are switched on (Setup → Customer Fields)
  const own = cols.custom.filter((f) => !f.off);
  const sections = sectionsOf(cols, true);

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
  const startExtra = useMemo<Record<string, string>>(() => Object.fromEntries(own.map((f) => [f.id, fieldValue(cols, lead.id, f)])), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [extra, setExtra] = useState<Record<string, string>>(startExtra);
  const extraChanged = own.filter((f) => (extra[f.id] ?? "").trim() !== (startExtra[f.id] ?? ""));
  const changed = [...(Object.keys(start) as (keyof LeadDetails)[]).filter((k) => d[k].trim() !== start[k]), ...extraChanged.map((f) => f.id)];
  const badEmail = !!d.email && !isEmail(d.email);
  const badPin = !!d.pincode && !isPincode(d.pincode);
  const badName = d.name.trim().length < 2;
  // only what was typed now is checked, so an old odd value never blocks an update
  const wrong = Object.fromEntries(extraChanged.map((f) => [f.id, badValue(f, extra[f.id] ?? "")]).filter(([, w]) => w));
  const detailsOk = !badEmail && !badPin && !badName && !Object.keys(wrong).length;
  const empty = (f: (typeof own)[number]) => !isFilled(f, extra[f.id] ?? "");
  const stillMissing = (["email", "pincode", "state"] as const).filter((k) => !d[k].trim()).length + own.filter(empty).length;
  const needOwn = own.filter((f) => f.required && empty(f));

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
  const ready = detailsOk && needOwn.length === 0 && (s ? missingAns.length === 0 : changed.length > 0);
  const summary = !detailsOk ? (Object.keys(wrong).length ? `${own.find((f) => wrong[f.id])?.label}: ${Object.values(wrong)[0]}` : "Fix the highlighted detail")
    : needOwn.length ? `Fill “${needOwn[0].label}” in Customer details`
    : s && missingAns.length ? `${s.name} · fill “${missingAns[0].label}”`
    : !s && !changed.length ? "Pick what happened, or fill the missing details"
    : [s?.name, ...(s ? fields.filter((f) => values[f.id]).slice(0, 1).map((f) => (f.type === "datetime" ? `next call ${prettyDate(values[f.id])}` : values[f.id])) : []),
      changed.length ? `${changed.length} detail${changed.length > 1 ? "s" : ""} updated` : ""].filter(Boolean).join(" · ");

  const save = () => {
    const det = { name: d.name.trim(), email: d.email.trim(), pincode: d.pincode, state: d.state };
    if (det.email) LEAD_EMAILS[lead.id] = det.email;
    if (changed.some((k) => k === "pincode" || k === "state")) saveLeadCols({ values: { ...cols.values, [lead.id]: { pincode: det.pincode, state: det.state } } });
    if (extraChanged.length) {
      const vals = Object.fromEntries(extraChanged.map((f) => [f.id, cleanValue(f, extra[f.id] ?? "") || (extra[f.id] ?? "").trim()]));
      const files = extraChanged.filter((f) => f.type === "file");
      if (files.length) keepFiles(files.map((f) => vals[f.id]).filter(Boolean), files.map((f) => startExtra[f.id]).filter(Boolean));
      saveExtra(lead.id, vals);
    }
    if (s) {
      // the date asked by the status is the next follow-up; without one, a follow-up that was due is done now
      const next = dateField ? followUpFrom(values[dateField.id] ?? "") : null, old = followUps()[lead.id];
      if (next) setFollowUp(lead.id, next);
      else if (old && (old.overdue || old.today || s.type.startsWith("Closed"))) setFollowUp(lead.id, null);
    }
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
          <div className="row nowrap" style={{ gap: 8 }}><b style={{ fontSize: 15 }}>{d.name || lead.name}</b><StatusPill id={lead.status} /></div>
          <div className="xs muted">+91 {lead.mobile} · {campaign}</div>
        </div>
        <button className="btn sm green" title="WhatsApp" aria-label="WhatsApp" onClick={() => toast({ title: `WhatsApp opened for ${lead.name}` })}><WhatsAppIcon size={15} color="#fff" /></button>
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
        <div className="ud-secs">
          <Sec title="Contact" icon={<UserIcon size={14} />} missing={d.email.trim() ? 0 : 1}>
            <Detail label="Name" icon={<UserIcon size={14} />} missing={false} error={badName ? "Enter the customer's name" : ""}>
              <input className="input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
            </Detail>
            <Detail label="Email" icon={<MailIcon size={14} />} missing={!d.email} error={badEmail ? "Check the email" : ""}>
              <input className="input" type="email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value.trim() })} placeholder="name@gmail.com" />
            </Detail>
          </Sec>
          {sections.map((sec) => {
            const isAddr = sec.name === ADDRESS;
            if (!sec.fields.length && !isAddr) return null;
            const miss = sec.fields.filter(empty).length + (isAddr ? [d.pincode, d.state].filter((x) => !x.trim()).length : 0);
            return (
              <Sec key={sec.name} title={sec.name} icon={isAddr ? <MapPinIcon size={14} /> : <ClipboardListIcon size={14} />} missing={miss}>
                {sec.fields.map((f) => (
                  <Detail key={f.id} label={f.label} icon={null} missing={empty(f) && !wrong[f.id]} required={f.required} error={wrong[f.id]} wide={isWide(f)}>
                    <CustomFieldInput field={f} value={extra[f.id] ?? ""} onChange={(v) => setExtra({ ...extra, [f.id]: v })} />
                  </Detail>
                ))}
                {isAddr && (<>
                  <Detail label="Pincode" icon={null} missing={!d.pincode} error={badPin ? "Enter a 6-digit pincode" : ""}>
                    <input className="input" inputMode="numeric" value={d.pincode} onChange={(e) => setPincode(e.target.value)} placeholder="400069" />
                  </Detail>
                  <Detail label="State" icon={null} missing={!d.state} hint={autoState && d.state ? "Filled from pincode" : ""}>
                    <Select value={d.state} onChange={(v) => { setD({ ...d, state: v }); setAutoState(false); setStateByHand(true); }} options={[{ value: "", label: "Choose state…" }, ...INDIAN_STATES]} />
                  </Detail>
                </>)}
              </Sec>
            );
          })}
          {canAddField && (making ? (
            <NewFieldForm onCancel={() => setMaking(false)} onCreate={(f) => { setMaking(false); toast({ title: `“${f.label}” added for every lead`, sub: f.group ? `In ${f.group}` : undefined }); }} />
          ) : (
            <div className="ud-add">
              <button type="button" className="btn sm soft" onClick={() => setMaking(true)}><PlusIcon size={14} /> Add field</button>
              <span className="xs muted">Put it in a section, e.g. Address › Landmark. Added for every lead.</span>
              {user?.role === "admin" && <Link className="btn sm ghost ml-auto" href="/setup/fields" onClick={onClose}><Settings2Icon size={14} /> Manage fields</Link>}
            </div>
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
              <div className="small"><WhatsAppIcon size={14} className="wa-inline" /> Send WhatsApp to customer with the call-back time</div>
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

function Detail({ label, icon, missing, required, error, hint, wide, children }: { label: string; icon?: React.ReactNode; missing: boolean; required?: boolean; error?: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`field ud-field ${wide ? "wide" : ""} ${missing ? "missing" : ""} ${missing && required ? "need" : ""} ${error ? "bad" : ""}`}>
      <label className="row nowrap" style={{ gap: 5 }}>{icon}{label}{required && <span style={{ color: "var(--red)" }}>*</span>}{missing && <span className={`ud-miss ${required ? "req" : ""}`}>{required ? "Required" : "Missing"}</span>}</label>
      {children}
      {error ? <div className="xs" style={{ color: "var(--red)" }}>{error}</div> : hint ? <div className="xs" style={{ color: "var(--green)" }}>✓ {hint}</div> : null}
    </div>
  );
}

/** One section of Customer details (Contact, Address, Requirement…). Click the header to fold it. */
function Sec({ title, icon, missing, children }: { title: string; icon: React.ReactNode; missing: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className={`ud-sec ${open ? "" : "shut"}`}>
      <button type="button" className="ud-sec-h" aria-expanded={open} onClick={() => setOpen(!open)}>
        {icon}<span>{title}</span>
        {missing > 0 ? <span className="ud-miss">{missing} missing</span> : <CheckCircle2Icon size={13} color="var(--green)" />}
        <ChevronDownIcon size={15} className="ud-sec-chev" />
      </button>
      {open && <div className="ud-grid">{children}</div>}
    </section>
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
