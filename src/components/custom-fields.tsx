"use client";

import { useState } from "react";
import { PlusIcon, XIcon } from "lucide-react";
import { Select } from "./select";
import { CUSTOM_TYPES, OTHER, addCustomField, sectionsOf, useLeadCols, type CustomField, type CustomFieldType } from "@/lib/lead-fields";

/** Input for one of the client's own fields (Budget, Address, Course…). */
export function CustomFieldInput({ field, value, onChange }: { field: CustomField; value: string; onChange: (v: string) => void }) {
  if (field.type === "choice") {
    return <Select value={value} onChange={onChange} options={[{ value: "", label: "Choose…" }, ...(field.options ?? [])]} />;
  }
  return (
    <input className="input" value={value} onChange={(e) => onChange(field.type === "number" ? e.target.value.replace(/[^\d.]/g, "") : e.target.value)}
      type={field.type === "date" ? "date" : "text"} inputMode={field.type === "number" ? "decimal" : undefined}
      placeholder={field.type === "number" ? "0" : field.type === "text" ? `Enter ${field.label.toLowerCase()}` : undefined} />
  );
}

const NEW_SEC = "__new_section";

/**
 * Small inline form to make a new field: name + kind (+ choices for "Pick one").
 * Used in Add lead, in Import (for a file column that has no field yet) and in the lead's details.
 */
export function NewFieldForm({ initial = "", group, onCreate, onCancel }: {
  initial?: string;
  /** put the field in this section; leave out to let the user pick one */
  group?: string;
  onCreate: (f: CustomField) => void; onCancel: () => void;
}) {
  const lf = useLeadCols();
  const [label, setLabel] = useState(initial);
  const [type, setType] = useState<CustomFieldType>("text");
  const [opts, setOpts] = useState("");
  const [sec, setSec] = useState(group ?? OTHER);
  const [newSec, setNewSec] = useState("");
  const options = opts.split(",").map((o) => o.trim()).filter(Boolean);
  const making = sec === NEW_SEC;
  const section = making ? newSec.trim() : sec === OTHER ? "" : sec;
  const ok = label.trim().length > 1 && (type !== "choice" || options.length > 1) && (!making || newSec.trim().length > 1);
  const create = () => ok && onCreate(addCustomField(label, type, options, section));
  return (
    <div className="nf-box">
      <div className="nf-row">
        <input className="input" autoFocus value={label} onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} placeholder="Field name, e.g. City" />
        <div className="nf-type"><Select value={type} onChange={(v) => setType(v as CustomFieldType)} options={CUSTOM_TYPES} /></div>
        {group === undefined && (
          <div className="nf-sec"><Select value={sec} onChange={setSec} ariaLabel="Section"
            options={[...sectionsOf(lf).map((x) => ({ value: x.name, label: x.name, sub: "Section" })), { value: NEW_SEC, label: "+ New section…" }]} /></div>
        )}
      </div>
      {making && <input className="input mt8" value={newSec} onChange={(e) => setNewSec(e.target.value)} placeholder="Section name, e.g. Loan details" />}
      {type === "choice" && <input className="input mt8" value={opts} onChange={(e) => setOpts(e.target.value)} placeholder="Choices, comma separated: 1 BHK, 2 BHK, 3 BHK" />}
      <div className="row mt8" style={{ gap: 6 }}>
        <span className="xs muted">Saved for every lead. Shows in the table, in Update and in exports.</span>
        <button className="btn sm ml-auto" onClick={onCancel}><XIcon size={13} /> Cancel</button>
        <button className="btn sm primary" disabled={!ok} onClick={create}><PlusIcon size={13} /> Create field</button>
      </div>
    </div>
  );
}
