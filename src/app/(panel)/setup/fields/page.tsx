"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, EyeIcon, FilterIcon, FolderPlusIcon, InfinityIcon, InfoIcon, LayersIcon, ListPlusIcon, LockIcon, MapPinIcon, PlusIcon,
  SearchIcon, SlidersHorizontalIcon, TargetIcon, Trash2Icon, UserRoundIcon,
} from "lucide-react";
import { Page } from "@/components/shell";
import { Card } from "@/components/ui";
import { Modal, Toggle, useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { CustomFieldInput, NewFieldForm, OptionsEditor, SliderEnds, TypePicker, isWide } from "@/components/custom-fields";
import { FilterSettings } from "@/components/field-filter";
import {
  ADDRESS, OTHER, INDIAN_STATES, addSection, fieldValue, leadFilters, moveCustomField, moveSection, pinFilter, removeCustomField, removeSection, renameOption,
  renameSection, sectionsOf, topFilters, updateCustomField, useLeadCols, type CustomField,
} from "@/lib/lead-fields";
import { hasOptions, isYesNo, numberOf, sliderOf, sortValues, typeLabel, type FieldType } from "@/lib/field-types";
import { ALL_LEADS, SAMPLE_LEADS } from "@/lib/data";
import { useImportedLeads } from "@/lib/imported-leads";

/** an icon + accent colour for each section header in the "Telecaller sees" preview */
function secLook(name: string, i: number) {
  const palette = ["#4f46e5", "#16a34a", "#7c3aed", "#0d9488", "#db2777", "#ea580c"];
  if (name === ADDRESS) return { icon: <MapPinIcon size={13} />, color: "#4f46e5" };
  if (name === OTHER) return { icon: <InfoIcon size={13} />, color: "#7c3aed" };
  if (/requir|budget|loan|interest|property|unit/i.test(name)) return { icon: <TargetIcon size={13} />, color: "#16a34a" };
  return { icon: <LayersIcon size={13} />, color: palette[i % palette.length] };
}

/**
 * Setup → Customer Fields, in two tabs:
 *  • Fields — the client builds the "Customer details" form: sections (Address, Requirement…) and fields of any kind in them.
 *    Every field gets its own column and filter on All Leads.
 *  • Filters — which of those filters show above the All Leads table; "More filters" there always has all of them.
 */
export default function CustomerFields() {
  const lf = useLeadCols();
  const [tab, setTab] = useState<"fields" | "filters">("fields");
  return (
    <Page title="Customer Fields" crumb="Acme Realty / Setup / Customer Fields"
      actions={<Link className="btn sm" href="/setup/lead-sources"><InfinityIcon size={14} /> Map Meta forms</Link>}>
      <div className="row" style={{ gap: 12 }}>
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={tab === "fields"} className={tab === "fields" ? "on" : ""} onClick={() => setTab("fields")}><ListPlusIcon size={14} className="seg-ico" /> Fields</button>
          <button role="tab" aria-selected={tab === "filters"} className={tab === "filters" ? "on" : ""} onClick={() => setTab("filters")}><FilterIcon size={13} className="seg-ico" /> Filters</button>
        </div>
        <span className="small muted">{tab === "fields" ? <>Make any kind of field. Each one gets its own <b>column</b> and <b>filter</b> in All Leads by itself.</> : <>Choose the filters your team sees above the table in <b>All Leads</b>.</>}</span>
      </div>
      {tab === "fields" ? <Fields /> : (
        <>
          <FilterPreview />
          <Card flush><FilterSettings /></Card>
          <div className="xs muted">{leadFilters(lf).length} filters in all. New fields add theirs here by themselves.</div>
        </>
      )}
    </Page>
  );
}

/** the top of All Leads, as it will look */
function FilterPreview() {
  const lf = useLeadCols();
  const all = leadFilters(lf), top = topFilters(lf);
  return (
    <Card title={<span className="row" style={{ gap: 6 }}><EyeIcon size={15} /> All Leads will look like this</span>}>
      <div className="lv-filters fs-look" aria-hidden>
        <span className="sbox"><SearchIcon size={14} /><span className="faint">Name, phone or email</span></span>
        {top.map((id) => <span key={id} className="ddsel sel-labeled"><span className="sel-label">{all.find((f) => f.id === id)!.label}</span><ChevronDownIcon size={13} className="sel-chev" /></span>)}
        <span className="lv-morefilters"><SlidersHorizontalIcon size={14} /> More filters</span>
      </div>
    </Card>
  );
}

function Fields() {
  const toast = useToast();
  const lf = useLeadCols();
  const imported = useImportedLeads();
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
  const changeType = (f: CustomField, type: FieldType) => {
    // a list made from a field that is already filled starts with the values leads have
    const saved = hasOptions(type) && !f.options?.length ? sortValues([...new Set([...imported, ...ALL_LEADS, ...SAMPLE_LEADS].map((l) => fieldValue(lf, l.id, f).trim()).filter((v) => v && v.length <= 40))]) : [];
    updateCustomField(f.id, { type, ...(saved.length > 0 && saved.length <= 30 && { options: saved }), ...(type === "slider" && { min: f.min ?? 0, max: f.max ?? 10 }) });
    toast({ title: `“${f.label}” is ${/^[aeiou]/i.test(typeLabel(type)) ? "an" : "a"} ${typeLabel(type)} field now`, sub: saved.length && saved.length <= 30 ? "Options filled in from your leads" : "Its column and filter in All Leads changed too" });
  };

  return (
    <>
      <div className="grid cf-grid">
        <div className="col" style={{ gap: 12 }}>
          {/* fixed contact fields */}
          <div className="card cf-contact"><LockIcon size={14} color="#94a3b8" /><b>Contact</b><span>Name</span><span>Mobile</span><span>Email</span><span className="xs muted ml-auto">every lead has these</span></div>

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

                {sec.fields.length > 0 && <div className="cf-row cf-row-h" aria-hidden><span /><span>Field name</span><span>Type</span><span>Section</span><span>Required</span><span>Show</span><span /></div>}
                {sec.fields.map((f, i) => (
                  <div key={f.id} className={`cf-row ${f.off ? "off" : ""}`}>
                    <span className="cf-ord">
                      <button className="btn xs ghost" aria-label="Move up" disabled={i === 0} onClick={() => moveCustomField(f.id, -1)}><ArrowUpIcon size={13} /></button>
                      <button className="btn xs ghost" aria-label="Move down" disabled={i === sec.fields.length - 1} onClick={() => moveCustomField(f.id, 1)}><ArrowDownIcon size={13} /></button>
                    </span>
                    <div className="cf-name"><input className="input" value={f.label} onChange={(e) => updateCustomField(f.id, { label: e.target.value })} aria-label="Field name" /></div>
                    <div className="cf-type"><TypePicker value={f.type} onChange={(t) => changeType(f, t)} /></div>
                    <div className="cf-move"><Select value={f.group ?? OTHER} ariaLabel="Section" onChange={(v) => { updateCustomField(f.id, { group: v === OTHER ? undefined : v }); toast({ title: `“${f.label}” moved to ${v}` }); }} options={secOptions} /></div>
                    {isYesNo(f) ? <span className="cf-tog" title="A Yes / No field always has an answer"><span className="faint">–</span></span>
                      : <label className="cf-tog"><Toggle label="Required" on={!!f.required} onChange={(v) => updateCustomField(f.id, { required: v })} /><span>Required</span></label>}
                    <label className="cf-tog"><Toggle label="Show" on={!f.off} onChange={(v) => updateCustomField(f.id, { off: !v })} /><span>Show</span></label>
                    <button className="btn xs ghost cf-del" aria-label="Delete field" style={{ color: "var(--red)" }} onClick={() => setDel(f)}><Trash2Icon size={14} /></button>
                    <FieldExtras f={f} metaUse={metaUse(f.id)} />
                  </div>
                ))}
                {isAddr && <div className="cf-row locked"><span className="cf-ord"><LockIcon size={13} color="#94a3b8" /></span><div className="small"><b>Pincode</b> and <b>State</b> <span className="xs muted">· always here, State fills from the pincode</span></div></div>}
                {!sec.fields.length && !isAddr && <div className="small muted" style={{ padding: "10px 14px" }}>No fields yet.</div>}

                <div className="cf-foot">
                  {adding === sec.name ? (
                    <NewFieldForm group={isOther ? "" : sec.name} onCancel={() => setAdding(null)}
                      onCreate={(f) => { setAdding(null); toast({ title: `“${f.label}” added`, sub: "Its column and filter are in All Leads now", actions: [{ label: "Show filter above table", light: true, onClick: () => { pinFilter(f.id); toast({ title: `“${f.label}” filter is above the table now` }); } }] }); }} />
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
          <div className="xs muted"><b>Required</b>: a lead can&apos;t be saved until it is filled. <b>Show</b> off: hidden from the forms, the table and the filters; saved values are kept.</div>
        </div>

        <div className="col cf-preview">
          <Card title={<span className="row" style={{ gap: 6 }}><EyeIcon size={15} /> Telecaller sees</span>} sub="Update lead → Customer details" flush>
            <div className="cf-mock">
              <div className="cf-mock-head">
                <span className="cf-mock-ava"><UserRoundIcon size={17} /></span>
                <div style={{ minWidth: 0 }}><b className="small">Customer details</b><div className="xs muted">The form a telecaller fills on each lead</div></div>
                <span className="cf-mock-badge">Live preview</span>
              </div>
              <div className="cf-mock-body">
                {sectionsOf(lf, true).map((sec, i) => {
                  const isAddr = sec.name === ADDRESS;
                  if (!sec.fields.length && !isAddr) return null;
                  const look = secLook(sec.name, i);
                  return (
                    <div key={sec.name} className="cf-sec">
                      <div className="cf-sec-h"><span className="cf-sec-ic" style={{ background: look.color }}>{look.icon}</span>{sec.name}</div>
                      <div className="grid g2" style={{ gap: 10 }}>
                        {sec.fields.map((f) => (
                          <div key={f.id} className={`field ${isWide(f) ? "wide" : ""}`}>
                            <label>{f.label || "Untitled"}{f.required && !isYesNo(f) && <span style={{ color: "var(--red)" }}> *</span>}</label>
                            <CustomFieldInput key={f.type} field={f} value={preview[f.id] ?? ""} onChange={(v) => setPreview({ ...preview, [f.id]: v })} />
                          </div>
                        ))}
                        {isAddr && (<>
                          <div className="field"><label>Pincode</label><input className="input" placeholder="400069" /></div>
                          <div className="field"><label>State</label><Select defaultValue="" options={[{ value: "", label: "Choose state…" }, ...INDIAN_STATES]} /></div>
                        </>)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Modal open={!!del} onClose={() => setDel(null)} title={`Delete “${del?.label}”?`} size="sm"
        footer={<><button className="btn ml-auto" onClick={() => setDel(null)}>Cancel</button>
          <button className="btn danger" onClick={() => { if (del) { removeCustomField(del.id); toast({ title: `“${del.label}” deleted` }); } setDel(null); }}><Trash2Icon size={14} /> Delete field</button></>}>
        <div className="small">It goes from Customer details, from the columns and filters of All Leads, and from Meta form mapping. To keep its data, turn <b>Show</b> off instead.</div>
      </Modal>
    </>
  );
}

/** what some kinds need below their row: the options, or the ends of a slider */
function FieldExtras({ f, metaUse }: { f: CustomField; metaUse: number }) {
  const [draft, setDraft] = useState("");
  const { min, max } = sliderOf(f);
  const [ends, setEnds] = useState({ min: String(min), max: String(max) });
  const listed = hasOptions(f.type), few = f.options?.length ?? 0;
  if (!listed && f.type !== "slider" && !metaUse) return null;
  const setRange = (a: string, b: string) => {
    setEnds({ min: a, max: b });
    const x = numberOf("number", a), y = numberOf("number", b);
    if (x !== null && y !== null && y > x) updateCustomField(f.id, { min: x, max: y });
  };
  return (
    <div className="cf-more">
      {listed && <OptionsEditor options={f.options ?? []} onChange={(options) => updateCustomField(f.id, { options })} onRename={(a, b) => renameOption(f.id, a, b)} draft={draft} setDraft={setDraft} />}
      {listed && few < 2 && f.type !== "checkbox" && <div className="xs" style={{ color: "#b45309" }}>Add at least 2 options for the telecaller to choose from.</div>}
      {listed && !few && f.type === "checkbox" && <div className="xs muted">Without options it is one Yes tick box. Add options to let them tick more than one.</div>}
      {f.type === "slider" && <SliderEnds min={ends.min} max={ends.max} onChange={setRange} />}
      {metaUse > 0 && <div className="xs muted"><InfinityIcon size={11} style={{ verticalAlign: -1 }} /> Filled from {metaUse} Meta form question{metaUse > 1 ? "s" : ""}</div>}
    </div>
  );
}
