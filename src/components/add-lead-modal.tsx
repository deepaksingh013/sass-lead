"use client";

import { useEffect, useState } from "react";
import { MailIcon, PhoneIcon, PlusIcon, UserIcon, UserPlusIcon } from "lucide-react";
import { useUser } from "./shell";
import { Modal } from "./interactive";
import { CAMPAIGNS, PICK_USERS, type Lead } from "@/lib/data";
import { ADDRESS, INDIAN_STATES, isPincode, saveExtra, sectionsOf, stateFromPincode, useLeadCols } from "@/lib/lead-fields";
import { badValue, cleanValue, isFilled, isYesNo } from "@/lib/field-types";
import { keepFiles } from "@/lib/lead-files";
import { CustomFieldInput, NewFieldForm, isWide } from "./custom-fields";
import { Select } from "@/components/select";

/** Simple "Add lead" form. Agents' leads are assigned to themselves. */
export function AddLeadModal({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (lead: Lead, email: string, place: { pincode: string; state: string }) => void }) {
  const user = useUser();
  const isAgent = user?.role === "agent";
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [campaign, setCampaign] = useState(CAMPAIGNS[3].name);
  const [owner, setOwner] = useState("");
  const [pincode, setPincode] = useState("");
  const [stateName, setStateName] = useState("");
  const lf = useLeadCols();
  const sections = sectionsOf(lf, true);
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [making, setMaking] = useState(false);
  useEffect(() => { if (open) { setName(""); setMobile(""); setEmail(""); setOwner(isAgent ? user?.name ?? "" : ""); setPincode(""); setStateName(""); setExtra({}); setMaking(false); } }, [open, isAgent, user?.name]);

  const digits = mobile.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const validMobile = /^[6-9]\d{9}$/.test(digits);
  const badPin = !!pincode && !isPincode(pincode);
  const own = sections.flatMap((x) => x.fields);
  const wrong = (id: string) => { const f = own.find((x) => x.id === id); return f ? badValue(f, extra[id] ?? "") : ""; };
  const need = own.find((f) => f.required && !isFilled(f, extra[f.id] ?? ""));
  const ready = name.trim().length > 1 && validMobile && !badPin && !need && !own.some((f) => wrong(f.id));

  const save = () => {
    const id = `lead-${Date.now().toString(36)}`;
    const filled = Object.fromEntries(own.map((f) => [f.id, cleanValue(f, extra[f.id] ?? "")]).filter(([, v]) => v));
    if (Object.keys(filled).length) { keepFiles(own.filter((f) => f.type === "file" && filled[f.id]).map((f) => filled[f.id])); saveExtra(id, filled); }
    onAdd({
      id, name: name.trim(), mobile: `${digits.slice(0, 2)}xxxx${digits.slice(-4)}`, campaign, status: "new",
      owner: owner || null, role: owner ? "Telecaller" : "", activity: "Just now", activitySub: "Added manually", recordings: 0,
    }, email.trim(), { pincode, state: stateName });
  };

  return (
    <Modal open={open} onClose={onClose} size="sm" title="Add lead" sub="A customer who called, walked in or was referred"
      footer={<>{name.trim() && validMobile && need && <span className="small muted">Fill “{need.label}”</span>}<button className="btn ml-auto" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!ready} onClick={save}><UserPlusIcon size={15} /> Add lead</button></>}>
      <div className="col" style={{ gap: 12 }}>
        <div className="field"><label>Name *</label>
          <div className="row nowrap" style={{ gap: 8 }}><UserIcon size={16} color="var(--muted)" /><input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" /></div>
        </div>
        <div className="field"><label>Mobile *</label>
          <div className="row nowrap" style={{ gap: 8 }}><PhoneIcon size={16} color="var(--muted)" /><input className="input" inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="98200 14410" /></div>
          {mobile && !validMobile && <div className="xs" style={{ color: "var(--red)" }}>Enter a 10-digit Indian mobile number</div>}
        </div>
        <div className="field"><label>Email</label>
          <div className="row nowrap" style={{ gap: 8 }}><MailIcon size={16} color="var(--muted)" /><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="optional" /></div>
        </div>
        <div className="grid g2">
          <div className="field"><label>Campaign</label>
            <Select options={[...CAMPAIGNS.map((c) => String(c.name))]} value={campaign} onChange={(v) => setCampaign(v)} />
          </div>
          <div className="field"><label>Assign to</label>
            {isAgent ? <div className="input muted">Me</div> : (
              <Select options={[{ value: "", label: "Leave unassigned" }, ...PICK_USERS.filter((u) => !u.leave).map((u) => String(u.name))]} value={owner} onChange={(v) => setOwner(v)} />
            )}
          </div>
        </div>
        {sections.map((sec) => {
          const isAddr = sec.name === ADDRESS;
          if (!sec.fields.length && !isAddr) return null;
          return (
            <div key={sec.name} className="al-sec">
              <b className="al-sec-h">{sec.name}</b>
              <div className="grid g2">
                {sec.fields.map((f) => (
                  <div key={f.id} className={`field ${isWide(f) ? "wide" : ""}`}><label>{f.label}{f.required && !isYesNo(f) && <span style={{ color: "var(--red)" }}> *</span>}</label><CustomFieldInput field={f} value={extra[f.id] ?? ""} onChange={(v) => setExtra({ ...extra, [f.id]: v })} />
                    {wrong(f.id) && <div className="xs" style={{ color: "var(--red)" }}>{wrong(f.id)}</div>}</div>
                ))}
                {isAddr && (<>
                  <div className="field"><label>Pincode</label>
                    <input className="input" inputMode="numeric" maxLength={6} value={pincode} onChange={(e) => { const p = e.target.value.replace(/\D/g, ""); setPincode(p); const st = stateFromPincode(p); if (st) setStateName(st); }} placeholder="400069" />
                    {badPin && <div className="xs" style={{ color: "var(--red)" }}>Enter a 6-digit pincode</div>}
                  </div>
                  <div className="field"><label>State</label>
                    <Select value={stateName} onChange={setStateName} options={[{ value: "", label: "Choose state…" }, ...INDIAN_STATES]} />
                  </div>
                </>)}
              </div>
            </div>
          );
        })}
        {!isAgent && (making
          ? <NewFieldForm onCancel={() => setMaking(false)} onCreate={(f) => { setMaking(false); setExtra({ ...extra, [f.id]: "" }); }} />
          : <button type="button" className="nf-add" style={{ alignSelf: "flex-start" }} onClick={() => setMaking(true)}><PlusIcon size={14} /> Make a new field</button>)}
        <div className="xs muted">If this number is already a lead, we&apos;ll flag it in Duplicate Leads.</div>
      </div>
    </Modal>
  );
}
