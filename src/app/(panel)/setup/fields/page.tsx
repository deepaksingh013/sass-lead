"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, EyeIcon, InfinityIcon, LockIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Page } from "@/components/shell";
import { Card, Note } from "@/components/ui";
import { Modal, Toggle, useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { CustomFieldInput, NewFieldForm } from "@/components/custom-fields";
import { CUSTOM_TYPES, addCustomField, moveCustomField, removeCustomField, updateCustomField, useLeadCols, type CustomField, type CustomFieldType } from "@/lib/lead-fields";

/** Fields every lead has. They can't be changed. */
const FIXED = ["Name", "Mobile", "Email", "Pincode", "State"];

/** One-tap ideas, so a small company doesn't start from a blank list. */
const IDEAS: { label: string; type: CustomFieldType; options?: string[] }[] = [
  { label: "City", type: "text" }, { label: "Address", type: "text" }, { label: "Company name", type: "text" },
  { label: "Occupation", type: "text" }, { label: "Requirement", type: "text" }, { label: "Alternate mobile", type: "text" },
];

export default function CustomerFields() {
  const toast = useToast();
  const lf = useLeadCols();
  const [adding, setAdding] = useState(false);
  const [del, setDel] = useState<CustomField | null>(null);
  const [preview, setPreview] = useState<Record<string, string>>({});
  const list = lf.custom;
  const ideas = IDEAS.filter((i) => !list.some((f) => f.label.toLowerCase() === i.label.toLowerCase()));
  // how many Meta form questions are saved into each field
  const metaUse = (id: string) => Object.values(lf.metaMaps).reduce((a, m) => a + Object.values(m).filter((v) => v === id).length, 0);

  return (
    <Page title="Customer Fields" crumb="Acme Realty / Setup / Customer Fields"
      actions={<Link className="btn sm" href="/setup/lead-sources"><InfinityIcon size={14} /> Map Meta forms</Link>}>
      <div className="grid cf-grid">
        <div className="col">
          <Card title="Your fields" sub="Telecallers fill these in Update lead → Customer details. They also show in All Leads columns, Import and exports." flush>
            <table className="tbl cf-tbl">
              <thead><tr><th style={{ width: 54 }}>Order</th><th>Field name</th><th style={{ width: 130 }}>Type</th><th style={{ width: 82 }}>Required</th><th style={{ width: 70 }}>Show</th><th style={{ width: 40 }} /></tr></thead>
              <tbody>
                {FIXED.map((n) => (
                  <tr key={n} className="cf-fixed">
                    <td><LockIcon size={13} color="#94a3b8" /></td>
                    <td><b>{n}</b> <span className="xs muted">· every lead has it</span></td>
                    <td className="small muted">Built-in</td><td /><td /><td />
                  </tr>
                ))}
                {list.map((f, i) => (
                  <tr key={f.id} style={{ opacity: f.off ? 0.55 : 1 }}>
                    <td>
                      <div className="row nowrap" style={{ gap: 2 }}>
                        <button className="btn xs ghost" aria-label="Move up" disabled={i === 0} onClick={() => moveCustomField(f.id, -1)}><ArrowUpIcon size={13} /></button>
                        <button className="btn xs ghost" aria-label="Move down" disabled={i === list.length - 1} onClick={() => moveCustomField(f.id, 1)}><ArrowDownIcon size={13} /></button>
                      </div>
                    </td>
                    <td>
                      <input className="input cf-in" value={f.label} onChange={(e) => updateCustomField(f.id, { label: e.target.value })} aria-label="Field name" />
                      {f.type === "choice" && (
                        <input className="input cf-in mt4" defaultValue={(f.options ?? []).join(", ")} placeholder="Choices, comma separated"
                          onBlur={(e) => updateCustomField(f.id, { options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean) })} aria-label="Choices" />
                      )}
                      {metaUse(f.id) > 0 && <div className="xs muted mt4"><InfinityIcon size={11} style={{ verticalAlign: -1 }} /> Filled from {metaUse(f.id)} Meta form question{metaUse(f.id) > 1 ? "s" : ""}</div>}
                    </td>
                    <td><Select value={f.type} onChange={(v) => updateCustomField(f.id, { type: v as CustomFieldType })} options={CUSTOM_TYPES} /></td>
                    <td><Toggle on={!!f.required} onChange={(v) => updateCustomField(f.id, { required: v })} /></td>
                    <td><Toggle on={!f.off} onChange={(v) => updateCustomField(f.id, { off: !v })} /></td>
                    <td><button className="btn xs ghost" aria-label="Delete field" style={{ color: "var(--red)" }} onClick={() => setDel(f)}><Trash2Icon size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ padding: 12 }}>
              {adding ? (
                <NewFieldForm onCancel={() => setAdding(false)} onCreate={(f) => { setAdding(false); toast({ title: `“${f.label}” added`, sub: "Telecallers see it in Customer details now" }); }} />
              ) : (
                <button className="btn sm primary" onClick={() => setAdding(true)}><PlusIcon size={14} /> Add field</button>
              )}
              {ideas.length > 0 && (
                <div className="row mt12" style={{ gap: 6 }}>
                  <span className="xs muted">Quick add:</span>
                  {ideas.map((i) => (
                    <button key={i.label} className="chip" style={{ fontSize: 12 }} onClick={() => { addCustomField(i.label, i.type, i.options); toast({ title: `“${i.label}” added` }); }}>+ {i.label}</button>
                  ))}
                </div>
              )}
            </div>
          </Card>
          <Note tone="blue">Required: the telecaller can&apos;t save an update until it is filled. Show off: the field is hidden from forms, but values already saved are kept.</Note>
        </div>

        <div className="col" style={{ position: "sticky", top: 12 }}>
          <Card title={<span className="row" style={{ gap: 6 }}><EyeIcon size={15} /> Telecaller sees</span>} sub="Update lead → Customer details">
            <div className="col" style={{ gap: 10 }}>
              {list.filter((f) => !f.off).map((f) => (
                <div key={f.id} className="field">
                  <label>{f.label || "Untitled"} {f.required ? <span style={{ color: "var(--red)" }}>*</span> : <span className="xs muted" style={{ fontWeight: 400 }}>(optional)</span>}</label>
                  <CustomFieldInput field={f} value={preview[f.id] ?? ""} onChange={(v) => setPreview({ ...preview, [f.id]: v })} />
                </div>
              ))}
              {list.filter((f) => !f.off).length === 0 && <div className="small muted">No fields of your own yet. Name, Mobile, Email, Pincode and State are always there.</div>}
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
