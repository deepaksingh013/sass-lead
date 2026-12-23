"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, EyeIcon, FolderPlusIcon, InfinityIcon, LockIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Page } from "@/components/shell";
import { Card, Note } from "@/components/ui";
import { Modal, Toggle, useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { CustomFieldInput, NewFieldForm } from "@/components/custom-fields";
import {
  ADDRESS, CUSTOM_TYPES, OTHER, INDIAN_STATES, addSection, moveCustomField, moveSection, removeCustomField, removeSection, renameSection,
  sectionsOf, updateCustomField, useLeadCols, type CustomField, type CustomFieldType,
} from "@/lib/lead-fields";

/**
 * Setup → Customer Fields. The client builds the "Customer details" form themselves:
 * sections (Address, Requirement, Loan details…) and the fields inside them (Address › City).
 */
export default function CustomerFields() {
  const toast = useToast();
  const lf = useLeadCols();
  const sections = sectionsOf(lf);
  const [adding, setAdding] = useState<string | null>(null);
  const [del, setDel] = useState<CustomField | null>(null);
  const [newSec, setNewSec] = useState("");
  const [preview, setPreview] = useState<Record<string, string>>({});
  const metaUse = (id: string) => Object.values(lf.metaMaps).reduce((a, m) => a + Object.values(m).filter((v) => v === id).length, 0);
  const movable = sections.filter((s) => s.name !== ADDRESS && s.name !== OTHER).map((s) => s.name);
  const secOptions = sections.map((s) => ({ value: s.name, label: s.name }));

  const createSection = () => {
    const n = newSec.trim();
    if (n.length < 2) return;
    addSection(n); setNewSec(""); setAdding(n);
    toast({ title: `Section “${n}” added`, sub: "Now add its fields" });
  };

  return (
    <Page title="Customer Fields" crumb="Acme Realty / Setup / Customer Fields"
      actions={<Link className="btn sm" href="/setup/lead-sources"><InfinityIcon size={14} /> Map Meta forms</Link>}>
      <div className="grid cf-grid">
        <div className="col" style={{ gap: 12 }}>
          <Note tone="blue">Build the <b>Customer details</b> form your telecallers fill. Group fields in sections, e.g. <b>Address</b> › House no., City, Pincode, State.</Note>

          {/* fixed contact fields */}
          <Card flush>
            <div className="cf-sec-h"><LockIcon size={14} color="#94a3b8" /><b>Contact</b><span className="xs muted">every lead has these</span></div>
            {["Name", "Mobile", "Email"].map((n) => <Locked key={n} name={n} />)}
          </Card>

          {sections.map((sec) => {
            const isAddr = sec.name === ADDRESS, isOther = sec.name === OTHER;
            if (isOther && !sec.fields.length && adding !== OTHER) return null;
            const mi = movable.indexOf(sec.name);
            return (
              <Card key={sec.name} flush>
                <div className="cf-sec-h">
                  {isAddr || isOther ? <b>{sec.name}</b> : (
                    <input className="input cf-sec-name" defaultValue={sec.name} aria-label="Section name" key={sec.name}
                      onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== sec.name) { renameSection(sec.name, v); toast({ title: `Renamed to “${v}”` }); } else e.target.value = sec.name; }}
                      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
                  )}
                  <span className="xs muted">{sec.fields.length + (isAddr ? 2 : 0)} field{sec.fields.length + (isAddr ? 2 : 0) === 1 ? "" : "s"}</span>
                  {mi >= 0 && (
                    <span className="row nowrap ml-auto" style={{ gap: 2 }}>
                      <button className="btn xs ghost" aria-label="Move section up" disabled={mi === 0} onClick={() => moveSection(sec.name, -1)}><ArrowUpIcon size={13} /></button>
                      <button className="btn xs ghost" aria-label="Move section down" disabled={mi === movable.length - 1} onClick={() => moveSection(sec.name, 1)}><ArrowDownIcon size={13} /></button>
                      <button className="btn xs ghost" aria-label="Delete section" title="Delete section (its fields move to Other details)" style={{ color: "var(--red)" }}
                        onClick={() => { removeSection(sec.name); toast({ title: `Section “${sec.name}” removed`, sub: sec.fields.length ? "Its fields moved to Other details" : undefined }); }}><Trash2Icon size={13} /></button>
                    </span>
                  )}
                </div>

                {sec.fields.map((f, i) => (
                  <div key={f.id} className={`cf-row ${f.off ? "off" : ""}`}>
                    <span className="cf-ord">
                      <button className="btn xs ghost" aria-label="Move up" disabled={i === 0} onClick={() => moveCustomField(f.id, -1)}><ArrowUpIcon size={13} /></button>
                      <button className="btn xs ghost" aria-label="Move down" disabled={i === sec.fields.length - 1} onClick={() => moveCustomField(f.id, 1)}><ArrowDownIcon size={13} /></button>
                    </span>
                    <div className="cf-name">
                      <input className="input" value={f.label} onChange={(e) => updateCustomField(f.id, { label: e.target.value })} aria-label="Field name" />
                      {f.type === "choice" && (
                        <input className="input mt4" defaultValue={(f.options ?? []).join(", ")} placeholder="Choices, comma separated"
                          onBlur={(e) => updateCustomField(f.id, { options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean) })} aria-label="Choices" />
                      )}
                      {metaUse(f.id) > 0 && <div className="xs muted mt4"><InfinityIcon size={11} style={{ verticalAlign: -1 }} /> Filled from {metaUse(f.id)} Meta form question{metaUse(f.id) > 1 ? "s" : ""}</div>}
                    </div>
                    <div className="cf-type"><Select value={f.type} ariaLabel="Type" onChange={(v) => updateCustomField(f.id, { type: v as CustomFieldType })} options={CUSTOM_TYPES} /></div>
                    <div className="cf-move"><Select value={f.group ?? OTHER} ariaLabel="Section" onChange={(v) => { updateCustomField(f.id, { group: v === OTHER ? undefined : v }); toast({ title: `“${f.label}” moved to ${v}` }); }} options={secOptions} /></div>
                    <label className="cf-tog"><Toggle on={!!f.required} onChange={(v) => updateCustomField(f.id, { required: v })} /><span>Required</span></label>
                    <label className="cf-tog"><Toggle on={!f.off} onChange={(v) => updateCustomField(f.id, { off: !v })} /><span>Show</span></label>
                    <button className="btn xs ghost cf-del" aria-label="Delete field" style={{ color: "var(--red)" }} onClick={() => setDel(f)}><Trash2Icon size={14} /></button>
                  </div>
                ))}
                {isAddr && <><Locked name="Pincode" /><Locked name="State" note="filled from pincode" /></>}
                {!sec.fields.length && !isAddr && <div className="small muted" style={{ padding: "10px 14px" }}>No fields yet.</div>}

                <div className="cf-foot">
                  {adding === sec.name ? (
                    <NewFieldForm group={isOther ? "" : sec.name} onCancel={() => setAdding(null)}
                      onCreate={(f) => { setAdding(null); toast({ title: `“${f.label}” added to ${sec.name}` }); }} />
                  ) : (
                    <button className="btn sm soft" onClick={() => setAdding(sec.name)}><PlusIcon size={14} /> Add field to {sec.name}</button>
                  )}
                </div>
              </Card>
            );
          })}

          <div className="cf-newsec">
            <FolderPlusIcon size={16} color="var(--primary)" />
            <input className="input" value={newSec} onChange={(e) => setNewSec(e.target.value)} onKeyDown={(e) => e.key === "Enter" && createSection()} placeholder="New section, e.g. Loan details, Family, Course" />
            <button className="btn sm primary" disabled={newSec.trim().length < 2} onClick={createSection}><PlusIcon size={14} /> Add section</button>
            {!sections.find((s) => s.name === OTHER)?.fields.length && adding !== OTHER && <button className="btn sm ghost" onClick={() => setAdding(OTHER)}>Field without a section</button>}
          </div>
          <div className="xs muted">Required: telecaller can&apos;t save an update until it is filled. Show off: hidden from forms, saved values are kept.</div>
        </div>

        <div className="col cf-preview">
          <Card title={<span className="row" style={{ gap: 6 }}><EyeIcon size={15} /> Telecaller sees</span>} sub="Update lead → Customer details">
            <div className="col" style={{ gap: 12 }}>
              {sectionsOf(lf, true).map((sec) => {
                const isAddr = sec.name === ADDRESS;
                if (!sec.fields.length && !isAddr) return null;
                return (
                  <div key={sec.name}>
                    <div className="al-sec-h">{sec.name}</div>
                    <div className="grid g2" style={{ gap: 8 }}>
                      {sec.fields.map((f) => (
                        <div key={f.id} className="field">
                          <label>{f.label || "Untitled"}{f.required && <span style={{ color: "var(--red)" }}> *</span>}</label>
                          <CustomFieldInput field={f} value={preview[f.id] ?? ""} onChange={(v) => setPreview({ ...preview, [f.id]: v })} />
                        </div>
                      ))}
                      {isAddr && (<>
                        <div className="field"><label>Pincode</label><input className="input" placeholder="400069" /></div>
                        <div className="field"><label>State</label><Select value="" options={[{ value: "", label: "Choose state…" }, ...INDIAN_STATES]} /></div>
                      </>)}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <Modal open={!!del} onClose={() => setDel(null)} title={`Delete “${del?.label}”?`} size="sm"
        footer={<><button className="btn ml-auto" onClick={() => setDel(null)}>Cancel</button>
          <button className="btn danger" onClick={() => { if (del) { removeCustomField(del.id); toast({ title: `“${del.label}” deleted` }); } setDel(null); }}><Trash2Icon size={14} /> Delete field</button></>}>
        <div className="small">It goes from Customer details, All Leads columns and Meta form mapping. To keep its data, turn <b>Show</b> off instead.</div>
      </Modal>
    </Page>
  );
}

function Locked({ name, note = "built-in" }: { name: string; note?: string }) {
  return (
    <div className="cf-row locked">
      <span className="cf-ord"><LockIcon size={13} color="#94a3b8" /></span>
      <div className="cf-name"><b className="small">{name}</b> <span className="xs muted">· {note}</span></div>
    </div>
  );
}
