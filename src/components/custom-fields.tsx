"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlignLeftIcon, AtSignIcon, CalendarClockIcon, CalendarDaysIcon, CalendarIcon, CalendarRangeIcon, CheckIcon, ChevronDownIcon, CircleDotIcon,
  ClockIcon, GripVerticalIcon, HashIcon, IndianRupeeIcon, LinkIcon, PaletteIcon, PaperclipIcon, PhoneIcon, PlusIcon, SlidersHorizontalIcon,
  SparklesIcon, SquareCheckIcon, SquareChevronDownIcon, ToggleRightIcon, TypeIcon, UploadIcon, XIcon, type LucideIcon,
} from "lucide-react";
import { movedTo, useDragSort, useToast } from "./interactive";
import { Pop } from "./pop";
import { Select } from "./select";
import { Truncate } from "./truncate";
import { OTHER, addCustomField, fieldNamed, sectionsOf, useLeadCols, type CustomField } from "@/lib/lead-fields";
import { FILE_ACCEPT, openFile, takeFile } from "@/lib/lead-files";
import {
  FIELD_GROUPS, TODAY, amountOf, amountText, cleanValue, fieldText, guessField, hasOptions, isYesNo, linesOf, mondayOf, numberOf, picksMany, safeLink, sliderOf,
  splitOptions, typeLabel, weekText, type FieldShape, type FieldType,
} from "@/lib/field-types";

const TYPE_ICON: Record<FieldType, LucideIcon> = {
  text: TypeIcon, longtext: AlignLeftIcon, phone: PhoneIcon, email: AtSignIcon, link: LinkIcon,
  dropdown: SquareChevronDownIcon, radio: CircleDotIcon, checkbox: SquareCheckIcon, toggle: ToggleRightIcon,
  number: HashIcon, amount: IndianRupeeIcon, slider: SlidersHorizontalIcon,
  date: CalendarIcon, time: ClockIcon, datetime: CalendarClockIcon, month: CalendarDaysIcon, week: CalendarRangeIcon,
  file: PaperclipIcon, color: PaletteIcon,
};
export function FieldIcon({ type, size = 14 }: { type: FieldType; size?: number }) { const I = TYPE_ICON[type]; return <I size={size} />; }

/* ==================== the input of each kind ==================== */

/** these need the full width of a two-column form */
export const isWide = (f: FieldShape) => f.type === "longtext" || f.type === "radio" || picksMany(f);

/** Input for one of the client's own fields (Budget, Parking, Move-in date…). */
export function CustomFieldInput({ field, value, onChange }: { field: CustomField; value: string; onChange: (v: string) => void }) {
  const name = useId();
  const v = cleanValue(field, value);
  const text = { className: "input", "aria-label": field.label, value, onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value) };
  const picker = { className: "input", "aria-label": field.label, value: v, onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value) };

  if (isYesNo(field)) {
    const on = v === "Yes";
    return field.type === "toggle"
      ? <span className="cfi-line"><button type="button" role="switch" aria-checked={on} aria-label={field.label} className={`toggle ${on ? "on" : ""}`} onClick={() => onChange(on ? "No" : "Yes")} /><span className={on ? "b" : "muted"}>{on ? "Yes" : "No"}</span></span>
      : <label className="cfi-line cfi-tick"><input type="checkbox" className="cb" checked={on} onChange={() => onChange(on ? "No" : "Yes")} /> Yes</label>;
  }
  switch (field.type) {
    case "longtext": return <textarea className="input" rows={2} aria-label={field.label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={`Enter ${field.label.toLowerCase()}`} />;
    case "phone": return <input {...text} type="tel" placeholder="98200 14410" onChange={(e) => onChange(e.target.value.replace(/[^\d+\s-]/g, ""))} />;
    case "email": return <input {...text} type="email" placeholder="name@gmail.com" onChange={(e) => onChange(e.target.value.trim())} />;
    case "link": return <input {...text} type="url" placeholder="https://…" onBlur={() => value.trim() && onChange(v)} />;
    case "dropdown": {
      const options = field.options ?? [];
      return <Select value={v} onChange={onChange} ariaLabel={field.label} options={[{ value: "", label: "Choose…" }, ...options, ...(v && !options.includes(v) ? [{ value: v, label: v, sub: "Not in the list now" }] : [])]} />;
    }
    case "radio": case "checkbox": {
      const many = field.type === "checkbox";
      const on = many ? linesOf(v) : v ? [v] : [];
      const options = [...(field.options ?? []), ...on.filter((x) => !field.options?.includes(x))];
      const next = (o: string) => (!many ? o : (on.includes(o) ? on.filter((x) => x !== o) : options.filter((x) => on.includes(x) || x === o)).join("\n"));
      return (
        <div className="cfi-opts" role={many ? "group" : "radiogroup"} aria-label={field.label}>
          {options.map((o) => (
            <label key={o} className={`cfi-opt ${on.includes(o) ? "on" : ""}`}>
              <input type={many ? "checkbox" : "radio"} name={name} checked={on.includes(o)} onChange={() => onChange(next(o))} />{o}
            </label>
          ))}
          {!many && v && <Clear onClick={() => onChange("")} />}
          {!options.length && <span className="small muted">No options yet</span>}
        </div>
      );
    }
    case "number": return <input {...text} type="text" inputMode="decimal" placeholder="0" onChange={(e) => onChange(e.target.value.replace(/(?!^-)[^\d.]/g, ""))} />;
    case "amount": return <AmountInput label={field.label} value={value} onChange={onChange} />;
    case "slider": {
      const { min, max } = sliderOf(field);
      const span = max - min;
      return (
        <span className="cfi-line cfi-slide">
          <input type="range" aria-label={field.label} min={min} max={max} step={span > 200 ? 10 ** Math.floor(Math.log10(span / 100)) : span < 2 ? 0.1 : 1} value={v || min} className={v ? "" : "unset"}
            onChange={(e) => onChange(e.target.value)} onClick={(e) => !v && onChange(e.currentTarget.value)} />
          <b className={v ? "" : "faint"}>{v || "–"}</b>{v && <Clear onClick={() => onChange("")} />}
        </span>
      );
    }
    case "date": return <input {...picker} type="date" max="2100-12-31" />;
    case "time": return <input {...picker} type="time" />;
    case "datetime": return <input {...picker} type="datetime-local" max="2100-12-31T23:59" />;
    case "month": return <MonthInput label={field.label} value={v} onChange={onChange} />;
    // any day can be picked: the week it falls in is saved
    case "week": return (
      <span className="cfi-line">
        <input {...picker} type="date" max="2100-12-31" onChange={(e) => onChange(/^0/.test(e.target.value) || !e.target.value ? e.target.value : mondayOf(e.target.value))} />
        {v && !v.startsWith("0") && <span className="xs muted nowrap-text">{weekText(v)}</span>}
      </span>
    );
    case "file": return <FileInput label={field.label} value={v} onChange={onChange} />;
    case "color": return (
      <span className="cfi-line">
        <span className={`cfi-swatch ${v ? "" : "none"}`} style={{ background: v || undefined }}><input type="color" aria-label={field.label} value={/^#[\da-f]{6}$/.test(v) ? v : "#4f46e5"} onChange={(e) => onChange(e.target.value)} onClick={(e) => !v && onChange(e.currentTarget.value)} /></span>
        <span className={`small ${v ? "" : "muted"}`}>{v || "Pick a colour"}</span>{v && <Clear onClick={() => onChange("")} />}
      </span>
    );
    default: return <input {...text} type="text" placeholder={`Enter ${field.label.toLowerCase()}`} />;
  }
}

function Clear({ onClick, label = "Clear" }: { onClick: () => void; label?: string }) {
  return <button type="button" className="cfi-x" aria-label={label} title={label} onClick={onClick}><XIcon size={13} /></button>;
}

/** Rupees the way people say them: "85 lakh", "1.2 cr" or 8500000. The full number is shown next to it. */
export function AmountInput({ label, value, onChange, placeholder = "85 lakh" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const nice = (x: string) => { const n = amountOf(x); return n === null ? x : amountText(n, true).slice(1); };
  const [text, setText] = useState(() => nice(value));
  const mine = useRef(value);
  useEffect(() => { if (value !== mine.current) { mine.current = value; setText(nice(value)); } }, [value]);
  const n = amountOf(text);
  const full = n === null ? "" : `₹${n.toLocaleString("en-IN")}`;
  const type = (t: string) => { const x = amountOf(t); mine.current = x === null ? t : String(x); setText(t); onChange(mine.current); };
  return (
    <span className="cfi-amt">
      <i>₹</i>
      <input className="input" aria-label={label} value={text} placeholder={placeholder} onChange={(e) => type(e.target.value.replace(/₹/g, ""))} onBlur={() => setText(nice(text))} />
      {full && full.slice(1) !== text.trim() && <em>{full}</em>}
    </span>
  );
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function MonthInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [y, m] = value ? value.split("-") : ["", ""];
  const now = Number(TODAY.slice(0, 4));
  const years = Array.from({ length: 41 }, (_, i) => String(now + 10 - i));
  if (y && !years.includes(y)) years.push(y);
  return (
    <span className="cfi-line">
      <Select value={m} ariaLabel={`${label}: month`} onChange={(x) => onChange(x ? `${y || now}-${x}` : "")} options={[{ value: "", label: "Month" }, ...MONTH_NAMES.map((n, i) => ({ value: String(i + 1).padStart(2, "0"), label: n }))]} />
      <Select value={y} ariaLabel={`${label}: year`} onChange={(x) => onChange(x ? `${x}-${m || "01"}` : "")} options={[{ value: "", label: "Year" }, ...years]} />
    </span>
  );
}

function FileInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [wrong, setWrong] = useState("");
  const take = (f?: File) => { if (!f) return; const r = takeFile(f); if ("error" in r) setWrong(r.error); else { setWrong(""); onChange(r.value); } };
  return (
    <span className="cfi-line cfi-file" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files[0]); }}>
      {value && <FileLink value={value} max={150} />}
      <button type="button" className="btn sm" aria-label={`${label}: choose file`} onClick={() => input.current?.click()}><UploadIcon size={13} /> {value ? "Change" : "Choose file"}</button>
      {value ? <Clear label="Remove file" onClick={() => onChange("")} /> : <span className={`xs ${wrong ? "" : "muted"}`} style={wrong ? { color: "var(--red)" } : undefined}>{wrong || "Photo, PDF, Word, Excel"}</span>}
      <input ref={input} type="file" hidden accept={FILE_ACCEPT} aria-label={label} onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
    </span>
  );
}
function FileLink({ value, max }: { value: string; max: number }) {
  const toast = useToast();
  const name = fieldText({ type: "file" }, value);
  return <button type="button" className="fv-link" onClick={async () => { if (!(await openFile(value))) toast({ title: "This file is not on this device", sub: "In the demo, files stay in the browser they were added from" }); }}><PaperclipIcon size={12} /><Truncate text={name} max={max} /></button>;
}

/* ==================== showing a value (All Leads, lead popup) ==================== */

/** One saved value, shown the way its kind is read. full: nothing is cut (lead popup). Empty → null */
export function FieldValue({ field, value, max = 180, full }: { field: CustomField; value: string; max?: number; full?: boolean }) {
  const v = cleanValue(field, value), text = fieldText(field, value);
  if (isYesNo(field)) return v === "Yes" ? <span className="fv-yes"><CheckIcon size={12} /> Yes</span> : <span className="faint">{text}</span>;
  if (!text) return null;
  const plain = full ? <span className="fv-full">{text}</span> : <Truncate text={text} max={max} />;
  if (!v) return plain; // old text that does not fit this kind
  if (field.type === "dropdown" || field.type === "radio") return <span className="fv-tag"><Truncate text={v} max={max} /></span>;
  if (field.type === "checkbox") {
    const list = linesOf(v), shown = full ? list : list.slice(0, 2);
    return <span className={`fv-tags ${full ? "full" : ""}`} title={full ? undefined : text}>{shown.map((x) => <span key={x} className="fv-tag"><Truncate text={x} max={110} /></span>)}{list.length > shown.length && <span className="fv-tag">+{list.length - shown.length}</span>}</span>;
  }
  if (field.type === "amount") return <span className="fv-num" title={`₹${Number(v).toLocaleString("en-IN")}`}>{text}</span>;
  if (field.type === "link" && safeLink(v)) return <a className="fv-link" href={safeLink(v)} target="_blank" rel="noopener noreferrer" title={v}><LinkIcon size={12} /><Truncate text={text} max={max} /></a>;
  if (field.type === "file") return <FileLink value={v} max={max} />;
  if (field.type === "color" && v.startsWith("#")) return <span className="fv-link plain"><i className="fv-dot" style={{ background: v }} />{v}</span>;
  return plain;
}

/* ==================== making and changing a field (setup) ==================== */

const PICKER_COLUMNS = [["Text"], ["Choices", "Numbers"], ["Date & time", "More"]];
/** Choose the kind of a field: every kind at a glance, with an icon and an example. */
export function TypePicker({ value, onChange }: { value: FieldType; onChange: (t: FieldType) => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const arrows = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const all = [...e.currentTarget.querySelectorAll("button")];
    all[(all.indexOf(document.activeElement as HTMLButtonElement) + d + all.length) % all.length]?.focus();
  };
  return (
    <>
      <button ref={btn} type="button" className={`ddsel ${open ? "open" : ""}`} aria-haspopup="listbox" aria-expanded={open} aria-label={`Type: ${typeLabel(value)}`} onClick={() => setOpen(!open)}>
        <span className="tp-ico"><FieldIcon type={value} size={15} /></span><span className="sel-value">{typeLabel(value)}</span><ChevronDownIcon size={15} className="sel-chev" />
      </button>
      <Pop anchor={btn} open={open} onClose={() => setOpen(false)} width={600} height={390}>
        <div className="tp" role="listbox" aria-label="Type of field" onKeyDown={arrows}>
          {PICKER_COLUMNS.map((groups) => (
            <div key={groups[0]}>
              {FIELD_GROUPS.filter((g) => groups.includes(g.group)).map((g) => (
                <div key={g.group}>
                  <div className="tp-h">{g.group}</div>
                  {g.items.map((t) => (
                    <button key={t.type} type="button" role="option" aria-selected={t.type === value} autoFocus={t.type === value} className={`tp-opt ${t.type === value ? "on" : ""}`}
                      onClick={() => { setOpen(false); if (t.type !== value) onChange(t.type); btn.current?.focus(); }}>
                      <span className="tp-ico"><FieldIcon type={t.type} size={16} /></span>
                      <span style={{ minWidth: 0 }}><b>{t.label}</b><small>{t.eg}</small></span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </Pop>
    </>
  );
}

/** The options of a dropdown, radio or checkbox field. Click a name to change it, drag the dots to reorder, paste a list to add many. */
export function OptionsEditor({ options, onChange, onRename, draft, setDraft, onEnter, autoFocus }: {
  options: string[]; onChange: (o: string[]) => void; onRename: (from: string, to: string) => void;
  /** the option being typed (kept by the parent, so "Create field" can count it too) */
  draft: string; setDraft: (t: string) => void;
  onEnter?: () => void; autoFocus?: boolean;
}) {
  const sort = useDragSort((from, to) => onChange(movedTo(options, from, to)));
  const has = (x: string) => options.some((o) => o.toLowerCase() === x.toLowerCase());
  const add = (t: string) => { const fresh = splitOptions(t).filter((x) => !has(x)); if (fresh.length) onChange([...options, ...fresh]); setDraft(""); };
  return (
    <div className="oe">
      {options.map((o, i) => (
        <span key={o} className={`oe-chip ${sort.dragging === i ? "drag" : ""}`} {...sort.row(i)}>
          <span className="oe-grip" {...sort.handle(i)}><GripVerticalIcon size={12} /></span>
          <OptionName name={o} onRename={(to) => { if (to.toLowerCase() !== o.toLowerCase() && has(to)) return false; onRename(o, to); return true; }} />
          <button type="button" aria-label={`Remove ${o}`} onClick={() => onChange(options.filter((x) => x !== o))}><XIcon size={12} /></button>
        </span>
      ))}
      <input className="oe-new" value={draft} autoFocus={autoFocus} aria-label="Add option" placeholder={options.length ? "+ Add option" : "Type an option, press Enter"}
        onChange={(e) => (/[,;]/.test(e.target.value) ? add(e.target.value) : setDraft(e.target.value))}
        onPaste={(e) => { const t = e.clipboardData.getData("text"); if (/[,;\n\t]/.test(t.trim())) { e.preventDefault(); add(`${draft}${t}`); } }}
        onKeyDown={(e) => { if (e.key !== "Enter") return; e.preventDefault(); if (draft.trim()) add(draft); else onEnter?.(); }}
        onBlur={() => { if (draft.trim()) add(draft); }} />
    </div>
  );
}
function OptionName({ name, onRename }: { name: string; onRename: (to: string) => boolean }) {
  const [text, setText] = useState(name);
  const done = () => { const t = text.replace(/[,;\n]/g, " ").replace(/\s+/g, " ").trim(); if (!t || t === name || !onRename(t)) setText(name); };
  // the hidden copy of the text gives the input its width
  return (
    <span className="oe-name"><span aria-hidden>{text || "…"}</span>
      <input value={text} size={1} aria-label={`Option ${name}`} title="Click to rename" onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />
    </span>
  );
}

/** From – To of a slider field. */
export function SliderEnds({ min, max, onChange }: { min: string; max: string; onChange: (min: string, max: string) => void }) {
  const clean = (t: string) => t.replace(/(?!^-)[^\d.]/g, "");
  return (
    <span className="cfi-line small">
      From <input className="input oe-end" inputMode="decimal" aria-label="Slider from" value={min} onChange={(e) => onChange(clean(e.target.value), max)} />
      to <input className="input oe-end" inputMode="decimal" aria-label="Slider to" value={max} onChange={(e) => onChange(min, clean(e.target.value))} />
    </span>
  );
}

const NEW_SEC = "__new_section";
/**
 * Small inline form to make a new field: name, kind (and its options), section, and how the telecaller will see it.
 * Used in Customer Fields, in Add lead, in Import (for a file column that has no field yet) and in the lead's details.
 */
export function NewFieldForm({ initial = "", group, samples, onCreate, onCancel }: {
  initial?: string;
  /** put the field in this section; leave out to let the user pick one */
  group?: string;
  /** values of the file column: the kind and the options are filled in from them */
  samples?: string[];
  onCreate: (f: CustomField) => void; onCancel: () => void;
}) {
  const lf = useLeadCols();
  const [guess] = useState(() => (samples ? guessField(samples) : undefined));
  const [label, setLabel] = useState(initial);
  const [type, setType] = useState<FieldType>(guess?.type ?? "text");
  const [options, setOptions] = useState<string[]>(guess?.options ?? []);
  const [draft, setDraft] = useState("");
  const [ends, setEnds] = useState({ min: "0", max: "10" });
  const [sec, setSec] = useState(group ?? OTHER);
  const [newSec, setNewSec] = useState("");
  const [sample, setSample] = useState("");
  const making = sec === NEW_SEC;
  const section = making ? newSec.trim() : sec === OTHER ? "" : sec;
  const listed = hasOptions(type);
  const all = splitOptions([...options, draft].join("\n"));
  const min = numberOf("number", ends.min) ?? 0, max = numberOf("number", ends.max) ?? 0;
  const shape: FieldShape = { type, ...(listed && { options: all }), ...(type === "slider" && { min, max }) };
  const problem = label.trim() && fieldNamed(lf, label, section) ? `“${label.trim()}” is already in ${section || OTHER}`
    : (type === "dropdown" || type === "radio") && all.length < 2 ? "Add at least 2 options"
    : type === "slider" && max <= min ? "“To” must be more than “From”" : "";
  const ok = label.trim().length > 1 && !problem && (!making || newSec.trim().length > 1);
  const create = () => ok && onCreate(addCustomField(label, shape, section));
  return (
    <div className="nf-box">
      <div className="nf-row">
        <input className="input" autoFocus value={label} aria-label="Field name" onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} placeholder="Field name, e.g. City" />
        <div className="nf-type"><TypePicker value={type} onChange={(t) => { setType(t); setSample(""); }} /></div>
        {group === undefined && (
          <div className="nf-sec"><Select value={sec} onChange={setSec} ariaLabel="Section"
            options={[...sectionsOf(lf).map((x) => ({ value: x.name, label: x.name, sub: "Section" })), { value: NEW_SEC, label: "+ New section…" }]} /></div>
        )}
      </div>
      {making && <input className="input mt8" value={newSec} aria-label="Section name" onChange={(e) => setNewSec(e.target.value)} placeholder="Section name, e.g. Loan details" />}
      {listed && (
        <div className="nf-part">
          <span className="nf-l">Options{type === "checkbox" && <small> leave empty for one Yes tick box</small>}</span>
          <OptionsEditor key={type} options={options} onChange={setOptions} onRename={(a, b) => setOptions(options.map((o) => (o === a ? b : o)))} draft={draft} setDraft={setDraft} onEnter={create} autoFocus={!samples} />
        </div>
      )}
      {type === "slider" && <div className="nf-part"><span className="nf-l">Range</span><SliderEnds min={ends.min} max={ends.max} onChange={(a, b) => setEnds({ min: a, max: b })} /></div>}
      <div className="nf-part nf-try">
        <span className="nf-l">Telecaller sees</span>
        <div className="field"><label>{label.trim() || "Field name"}</label><CustomFieldInput key={type} field={{ id: "try", label: label.trim() || "value", ...shape }} value={sample} onChange={setSample} /></div>
      </div>
      <div className="row mt8" style={{ gap: 6 }}>
        <span className="xs muted" style={{ flex: "1 1 180px" }}>
          {problem ? <span style={{ color: "#b45309", fontWeight: 600 }}>{problem}</span>
            : guess && guess.type !== "text" && type === guess.type ? <><SparklesIcon size={12} style={{ verticalAlign: -2 }} /> {typeLabel(type)} fits this column. Change it if you like.</>
            : <>Its column and filter come in All Leads by themselves.</>}
        </span>
        <button type="button" className="btn sm" onClick={onCancel}><XIcon size={13} /> Cancel</button>
        <button type="button" className="btn sm primary" disabled={!ok} onClick={create}><PlusIcon size={13} /> Create field</button>
      </div>
    </div>
  );
}
