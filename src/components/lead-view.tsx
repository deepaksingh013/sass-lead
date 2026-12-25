"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import {
  AlarmClockIcon, AlertCircleIcon, CalendarClockIcon, ClockIcon, MailIcon, MapPinIcon, MegaphoneIcon, PencilIcon, PhoneIcon,
  PlayIcon, SmartphoneIcon, UserCheckIcon, UserPlusIcon,
} from "lucide-react";
import { Avatar, StatusBadge } from "./ui";
import { Drawer, useToast } from "./interactive";
import { UpdateLeadModal, type LeadDetails } from "./update-lead-modal";
import { ComposeEmail } from "./email-compose";
import { WhatsAppModal } from "./whatsapp-chat";
import { WhatsAppIcon } from "./icons";
import { Truncate } from "./truncate";
import { LEAD_EMAILS, STATUSES, type Lead } from "@/lib/data";
import { FollowUpButton } from "./follow-up";
import { useFollowUps } from "@/lib/follow-ups";
import { addedOf, platformOf, remarkOf } from "@/lib/lead-meta";
import { ADDRESS, fieldValue, locationOf, sectionsOf, useLeadCols } from "@/lib/lead-fields";
import { isFilled } from "@/lib/field-types";
import { FieldIcon, FieldValue } from "./custom-fields";

type Saved = (status: string, details?: LeadDetails) => void;
type Ctx = { view: (lead: Lead, opts?: { onSaved?: Saved }) => void };
const LeadViewCtx = createContext<Ctx>({ view: () => {} });

/** Open the lead view popup from anywhere: `useLeadView().view(lead)`. */
export const useLeadView = () => useContext(LeadViewCtx);

/**
 * One lead, shown in a side popup instead of a new page. Agents and clients see every detail at a glance
 * and can call, WhatsApp, email or update the lead right there.
 */
export function LeadViewProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const cols = useLeadCols();
  const [lead, setLead] = useState<Lead | null>(null);
  const [onSaved, setOnSaved] = useState<{ fn?: Saved }>({});
  const [mode, setMode] = useState<"view" | "update" | "email" | null>(null);
  const [wa, setWa] = useState(false);

  const view = useCallback<Ctx["view"]>((l, opts) => { setLead(l); setOnSaved({ fn: opts?.onSaved }); setMode("view"); }, []);
  const close = () => setMode(null);

  const place = lead ? locationOf(cols, lead.id) : { pincode: "", state: "" };
  const email = lead ? LEAD_EMAILS[lead.id] ?? "" : "";
  const next = useFollowUps();
  const nx = lead ? next[lead.id] : undefined;
  const sections = sectionsOf(cols, true);
  const missing = lead ? [!email && "Email", !place.pincode && "Pincode", !place.state && "State",
    ...sections.flatMap((s) => s.fields).filter((f) => f.required && !isFilled(f, fieldValue(cols, lead.id, f))).map((f) => f.label)].filter(Boolean) as string[] : [];

  return (
    <LeadViewCtx.Provider value={{ view }}>
      {children}

      {lead && (
        <Drawer open={mode === "view"} onClose={close}
          title={<span className="row nowrap" style={{ gap: 10 }}><Avatar name={lead.name} /><span style={{ minWidth: 0 }}><Truncate text={lead.name} max={300} /><span className="xs muted" style={{ display: "block", fontWeight: 400 }}>+91 {lead.mobile}</span></span></span>}
          footer={<><button className="btn" onClick={close}>Close</button><button className="btn primary ml-auto" onClick={() => setMode("update")}><PencilIcon size={15} /> Update lead</button></>}>
          <div className="col" style={{ gap: 16 }}>
            {/* status + quick actions */}
            <div className="row" style={{ gap: 8 }}>
              <StatusBadge id={lead.status} />
              <span className="lvw-chip"><SmartphoneIcon size={12} /> {platformOf(lead)}</span>
              <span className="lvw-chip"><ClockIcon size={12} /> Added {addedOf(lead.id).at}</span>
            </div>
            <div className="lvw-actions">
              <button className="lvw-act wa" onClick={() => setWa(true)}><WhatsAppIcon size={18} />WhatsApp</button>
              <button className="lvw-act" disabled={!email} onClick={() => setMode("email")}><MailIcon size={18} />Email</button>
              <button className="lvw-act primary" onClick={() => setMode("update")}><PencilIcon size={18} />Update</button>
            </div>

            {missing.length > 0 && (
              <button className="lvw-missing" onClick={() => setMode("update")}>
                <AlertCircleIcon size={16} /> <span><b>{missing.join(", ")}</b> missing. <u>Fill now</u></span>
              </button>
            )}

            {/* follow-up + last remark */}
            <div className="grid g2" style={{ gap: 10 }}>
              <div className={`lvw-box ${nx?.overdue ? "late" : ""}`}>
                <span className="lvw-label">{nx?.overdue ? <AlarmClockIcon size={13} /> : <CalendarClockIcon size={13} />} Next follow-up</span>
                <FollowUpButton lead={lead} />
                {nx?.overdue && <span className="xs" style={{ color: "var(--red)" }}>Overdue</span>}
              </div>
              <div className="lvw-box">
                <span className="lvw-label"><UserCheckIcon size={13} /> Assigned to</span>
                <b className="small">{lead.owner ?? "Not assigned"}</b>
              </div>
            </div>
            <div className="lvw-box">
              <span className="lvw-label">Last remark</span>
              <span className="small" style={{ lineHeight: 1.5 }}>{remarkOf(lead)}</span>
            </div>

            {/* details */}
            <div>
              <div className="lvw-title">Details</div>
              <div className="lvw-kv">
                <Row icon={<PhoneIcon size={14} />} k="Mobile" v={`+91 ${lead.mobile}`} />
                <Row icon={<MailIcon size={14} />} k="Email" v={email} />
                <Row icon={<MegaphoneIcon size={14} />} k="Campaign" v={lead.campaign} />
              </div>
              {/* the client's own fields, section by section */}
              {sections.map((sec) => (sec.fields.length > 0 || sec.name === ADDRESS) && (
                <div key={sec.name} className="lvw-sec">
                  <div className="lvw-sub">{sec.name}</div>
                  <div className="lvw-kv">
                    {sec.fields.map((f) => { const v = fieldValue(cols, lead.id, f); return <Row key={f.id} icon={<FieldIcon type={f.type} />} k={f.label} v={isFilled(f, v) || v.trim() ? <FieldValue field={f} value={v} max={300} full /> : ""} />; })}
                    {sec.name === ADDRESS && <><Row icon={<MapPinIcon size={14} />} k="Pincode" v={place.pincode} /><Row icon={<MapPinIcon size={14} />} k="State" v={place.state} /></>}
                  </div>
                </div>
              ))}
            </div>

            {/* calls */}
            <div>
              <div className="lvw-title">Calls &amp; recordings <span className="muted" style={{ fontWeight: 400 }}>({lead.recordings})</span></div>
              {lead.recordings === 0 ? <div className="small muted">No calls yet.</div> : (
                <div className="col" style={{ gap: 6 }}>
                  {Array.from({ length: lead.recordings }, (_, i) => (
                    <div key={i} className="lvw-call">
                      <button className="lv-icon" aria-label="Play recording" onClick={() => toast({ title: "Playing recording", sub: `Call ${lead.recordings - i}` })}><PlayIcon size={14} /></button>
                      <span className="small" style={{ flex: 1 }}>{["Today, 4:12 PM", "Yesterday, 6:20 PM", "17 Dec, 11:02 AM", "15 Dec, 5:30 PM"][i % 4]}</span>
                      <span className="xs muted">{["3:42", "0:48", "1:20", "2:05"][i % 4]} · {(lead.owner ?? "Agent").split(" ")[0]}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* timeline */}
            <div>
              <div className="lvw-title">Activity</div>
              <div className="lvw-tl">
                <Item icon={<PencilIcon size={12} />} t={`Status: ${STATUSES.find((x) => x.id === lead.status)?.name ?? lead.status}`} s={`${lead.activity} · ${lead.activitySub}`} />
                {lead.owner && <Item icon={<UserCheckIcon size={12} />} t={`Assigned to ${lead.owner}`} s={addedOf(lead.id).at} />}
                <Item icon={<UserPlusIcon size={12} />} t={`Lead added from ${platformOf(lead)}`} s={`${addedOf(lead.id).at} · ${lead.campaign}`} />
              </div>
            </div>
          </div>
        </Drawer>
      )}

      {lead && mode === "update" && (
        <UpdateLeadModal lead={lead} campaign={lead.campaign} onClose={() => setMode("view")}
          onSave={(s, det) => {
            const next = { ...lead, status: s, name: det?.name || lead.name, activity: "Just now", activitySub: "Updated by you" };
            setLead(next); setMode("view"); onSaved.fn?.(s, det);
            if (!onSaved.fn) toast({ title: `${next.name} updated`, sub: s === lead.status ? "Details saved" : `Status → ${STATUSES.find((x) => x.id === s)?.name ?? s}` });
          }} />
      )}
      {lead && wa && <WhatsAppModal lead={lead} onClose={() => setWa(false)} />}
      <ComposeEmail open={!!lead && mode === "email"} onClose={() => setMode("view")} leadId={lead?.id ?? null}
        onSent={() => { setMode("view"); toast({ title: `Email sent to ${lead?.name}` }); }} />
    </LeadViewCtx.Provider>
  );
}

function Row({ icon, k, v }: { icon: ReactNode; k: string; v: ReactNode }) {
  return (
    <div className="lvw-row">
      <span className="lvw-k">{icon}{k}</span>
      <span className="lvw-v">{typeof v === "string" && v ? <Truncate text={v} max={300} /> : v || <span className="lvw-empty">Not added</span>}</span>
    </div>
  );
}
function Item({ icon, t, s }: { icon: ReactNode; t: string; s: string }) {
  return (
    <div className="lvw-tli"><span className="lvw-dot">{icon}</span><div><div className="small b">{t}</div><div className="xs muted">{s}</div></div></div>
  );
}
