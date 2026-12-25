"use client";

import { useMemo, useRef, useState } from "react";
import {
  ActivityIcon, AlarmClockIcon, ArrowDownIcon, ArrowUpIcon, BuildingIcon, CalendarPlusIcon, CheckIcon, ChevronDownIcon, CircleDotIcon, GripVerticalIcon, LockIcon,
  MailIcon, MegaphoneIcon, MessageSquareTextIcon, MicIcon, PhoneCallIcon, RotateCcwIcon, SearchIcon, Share2Icon, UserCogIcon, UserRoundIcon, UsersIcon, XIcon, type LucideIcon,
} from "lucide-react";
import { AmountInput, FieldIcon } from "./custom-fields";
import { movedTo, useDragSort } from "./interactive";
import { Pop } from "./pop";
import { amountOf, numberOf, sliderOf } from "@/lib/field-types";
import {
  FILLED, NOT_FILLED, countNotFilled, filterKind, filterText, isOn, matchField, optionCounts, quickRanges, type FilterField, type FilterValue,
} from "@/lib/lead-filters";
import { leadFilters, saveLeadCols, saveTopFilters, topFilters, useLeadCols, type LeadFilter } from "@/lib/lead-fields";

/** What the leads have in one field: every lead, and only the leads that pass the other filters (the counts come from these). */
export interface LeadValues { all: string[]; now: string[] }
export interface FilterBodyProps {
  field: FilterField; value: FilterValue; onChange: (v: FilterValue) => void; data: LeadValues;
  /** one pick is enough (Yes / No, a ready range): the small popup closes */
  onClose: () => void;
  /** the small popup: puts the cursor in the search box, and has Clear and Done at the bottom */
  popup?: boolean;
}

const BUILTIN_ICON: Record<string, LucideIcon> = {
  status: CircleDotIcon, campaign: MegaphoneIcon, assigned: UserRoundIcon, added: CalendarPlusIcon, followup: AlarmClockIcon, activity: ActivityIcon,
  calls: PhoneCallIcon, recording: MicIcon, remark: MessageSquareTextIcon, team: UsersIcon, branch: BuildingIcon, role: UserCogIcon, platform: Share2Icon, email: MailIcon,
};
export function FilterIcon({ id, field, size = 14 }: { id: string; field?: { type: FilterField["type"] }; size?: number }) {
  const I = BUILTIN_ICON[id];
  return I ? <I size={size} /> : <FieldIcon type={field?.type ?? "text"} size={size} />;
}

/** Filter button above the table: just its name, and what is picked once it is on (× clears it). Opens the choices of that one filter. */
export function FieldFilter({ field, value, onChange, values }: { field: FilterField; value?: FilterValue; onChange: (v: FilterValue) => void; values: () => LeadValues }) {
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const range = ["range", "date", "time"].includes(filterKind(field));
  const long = Object.values(field.look ?? {}).some((x) => x.label.length > 24) || field.options?.some((o) => o.length > 24);
  const on = isOn(value);
  return (
    <span className={`ffx ${on ? "on" : ""}`}>
      <button ref={btn} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={`Filter: ${field.label}`} title={on ? `${field.label}: ${filterText(field, value)}` : undefined}
        className={`ddsel sel-labeled ${on ? "on" : ""} ${open ? "open" : ""}`} onClick={() => setOpen(!open)}>
        <span className="sel-label">{field.label}</span>{on ? <span className="sel-value">{filterText(field, value)}</span> : <ChevronDownIcon size={15} className="sel-chev" />}
      </button>
      {on && <button type="button" className="ffx-x" aria-label={`Remove ${field.label} filter`} title="Remove" onClick={() => { setOpen(false); onChange({}); }}><XIcon size={13} /></button>}
      <Pop anchor={btn} open={open} onClose={() => setOpen(false)} width={range ? 296 : long ? 310 : 250} height={380}>
        <Loaded field={field} value={value ?? {}} onChange={onChange} values={values} onClose={() => setOpen(false)} />
      </Pop>
    </span>
  );
}
/** counts are worked out once, when the popup opens */
function Loaded({ values, ...p }: Omit<FilterBodyProps, "data" | "popup"> & { values: () => LeadValues }) {
  const [data] = useState(values);
  return <FilterBody {...p} data={data} popup />;
}

/** The choices of one filter, made from the field itself: its options, Yes / No, easy ranges, dates or typed text. */
export function FilterBody(p: FilterBodyProps) {
  const { field, data } = p;
  const kind = filterKind(field);
  const Body = kind === "yesno" ? YesNoBody : kind === "list" || kind === "text" ? ListBody : RangeBody;
  const empty = !field.always && kind !== "yesno" && countNotFilled(field, data.all) === data.all.length;
  return (
    <>
      {empty && <div className="ff-hint">No lead has <b>{field.label}</b> filled yet. This filter fills up as your team updates leads.</div>}
      <Body {...p} />
    </>
  );
}

function Opt({ on, round, label, n, dot, onClick }: { on: boolean; round?: boolean; label: string; n: number; dot?: string; onClick: () => void }) {
  return (
    <button type="button" role="option" aria-selected={on} title={label.length > 26 ? label : undefined} className={`sel-opt ms-opt ${on ? "on" : n ? "" : "zero"}`} onClick={onClick}>
      <span className={`ms-box ${round ? "ff-round" : ""} ${on ? "on" : ""}`}>{on && !round && <CheckIcon size={12} />}</span>
      {dot && <span className="sel-dot" style={{ background: dot }} />}
      <span className="sel-opt-l" style={{ flex: 1 }}>{label}</span><span className="ff-n">{n.toLocaleString("en-IN")}</span>
    </button>
  );
}
function Foot({ onClear, onClose }: { onClear: () => void; onClose: () => void }) {
  return <div className="ms-foot"><button type="button" className="link xs" onClick={onClear}>Clear</button><button type="button" className="btn primary xs ml-auto" onClick={onClose}>Done</button></div>;
}

/** Options to tick. For text fields, typing filters at once and the list shows the values leads already have. */
function ListBody({ field, value, onChange, data, onClose, popup }: FilterBodyProps) {
  const typing = filterKind(field) === "text";
  const all = useMemo(() => optionCounts(field, data.all, data.now), [field, data]);
  const none = countNotFilled(field, data.now);
  const picks = value.in ?? [];
  // letters typed with nothing ticked are the filter themselves ("pun" → Pune); else they only search this list
  const [find, setFind] = useState("");
  const live = typing && !picks.length;
  const q = live ? value.text ?? "" : find;
  const type = (x: string) => (live ? onChange({ text: x }) : setFind(x));
  const t = q.trim().toLowerCase();
  const shown = t ? all.filter((o) => o.label.toLowerCase().includes(t) || o.value.toLowerCase().includes(t)) : all;
  const hits = live && t ? data.now.filter((r) => matchField(field, { text: q }, r)).length : 0;
  const tick = (v: string) => {
    if (typing) setFind("");
    onChange({ in: picks.includes(v) ? picks.filter((x) => x !== v) : field.single ? [v] : [...picks, v] });
    if (field.single) onClose();
  };
  return (
    <>
      {(typing || all.length > (popup ? 8 : 14)) && (
        <div className="sel-search"><SearchIcon size={14} />
          <input autoFocus={popup} value={q} aria-label={`Search ${field.label}`} onChange={(e) => type(e.target.value)} onKeyDown={(e) => e.key === "Enter" && onClose()} placeholder={typing ? "Type a few letters…" : "Search options…"} />
        </div>
      )}
      <div className="sel-list" role="listbox" aria-multiselectable={!field.single} aria-label={field.label}>
        {live && t && <div className="ff-hint">{hits === 1 ? "1 lead has" : `${hits || "No"} leads have`} “{q.trim()}”</div>}
        {!shown.length && t && !typing && <div className="sel-empty">No match for “{q}”</div>}
        {shown.map((o) => <Opt key={o.value} round={field.single} on={picks.includes(o.value)} label={o.label} n={o.n} dot={o.dot} onClick={() => tick(o.value)} />)}
        {!t && !field.always && <>
          {all.length > 0 && <div className="ff-line" />}
          {typing && <Opt on={picks.includes(FILLED)} label="Filled" n={data.now.length - none} onClick={() => tick(FILLED)} />}
          <Opt on={picks.includes(NOT_FILLED)} label="Not filled" n={none} onClick={() => tick(NOT_FILLED)} />
        </>}
      </div>
      {popup && <Foot onClear={() => { setFind(""); onChange({}); }} onClose={onClose} />}
    </>
  );
}

function YesNoBody({ field, value, onChange, data, onClose, popup }: FilterBodyProps) {
  const pick = (v: string) => { onChange(value.in?.includes(v) ? {} : { in: [v] }); onClose(); };
  return (
    <div className="sel-list" role="listbox" aria-label={field.label}>
      {["Yes", "No"].map((v) => <Opt key={v} round on={!!value.in?.includes(v)} label={filterText(field, { in: [v] })} n={data.now.filter((r) => matchField(field, { in: [v] }, r)).length} onClick={() => pick(v)} />)}
      {popup && isOn(value) && <button type="button" className="sel-opt ff-any" onClick={() => { onChange({}); onClose(); }}>Any</button>}
    </div>
  );
}

/** Ready ranges (one click), or From – To of your own. */
function RangeBody({ field, value, onChange, data, onClose, popup }: FilterBodyProps) {
  const kind = filterKind(field);
  const quick = useMemo(() => quickRanges(field, data.all, data.now), [field, data]);
  const set = (from?: string, to?: string) => onChange(from || to ? { from: from || undefined, to: to || undefined } : {});
  const noneOn = !!value.in?.includes(NOT_FILLED);
  return (
    <>
      <div className="sel-list" role="listbox" aria-label={field.label}>
        {quick.map((r) => {
          const on = !!(value.from || value.to) && value.from === r.from && value.to === r.to;
          return <Opt key={r.label} round on={on} label={r.label} n={r.n} onClick={() => { set(on ? undefined : r.from, on ? undefined : r.to); if (!on) onClose(); }} />;
        })}
        {!field.always && <Opt round on={noneOn} label="Not filled" n={countNotFilled(field, data.now)} onClick={() => { onChange(noneOn ? {} : { in: [NOT_FILLED] }); if (!noneOn) onClose(); }} />}
      </div>
      <div className="ff-own">
        {quick.length > 0 && <div className="ff-own-t">Or choose your own</div>}
        <div className="ff-range">
          <label><span>From</span><End field={field} value={value.from ?? ""} onChange={(v) => set(v, value.to)} name="From" hint={kind === "range" ? "Lowest" : ""} /></label>
          <label><span>To</span><End field={field} value={value.to ?? ""} onChange={(v) => set(value.from, v)} name="To" hint={kind === "range" ? "Highest" : ""} /></label>
        </div>
      </div>
      {popup && <Foot onClear={() => onChange({})} onClose={onClose} />}
    </>
  );
}
/** one end of a range, typed the same way as the field itself ("50 lakh", a date, a time) */
function End({ field, value, onChange, name, hint }: { field: FilterField; value: string; onChange: (v: string) => void; name: string; hint: string }) {
  const kind = filterKind(field);
  const label = `${field.label} ${name.toLowerCase()}`;
  if (field.type === "amount") return <AmountInput label={label} value={value} placeholder={hint} onChange={(v) => { if (!v || amountOf(v) !== null) onChange(v); }} />;
  if (kind === "range") return <input className="input" inputMode="decimal" aria-label={label} placeholder={field.type === "slider" ? String(name === "From" ? sliderOf(field).min : sliderOf(field).max) : hint} value={value} onChange={(e) => { const t = e.target.value.replace(/(?!^-)[^\d.]/g, ""); if (!t || t === "-" || numberOf("number", t) !== null) onChange(t); }} />;
  return <input className="input" type={kind === "time" ? "time" : "date"} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />;
}

/* ==================== Filter settings ==================== */

/** Which filters sit above the All Leads table, and in what order. Tick one to bring it up. "More filters" always has all of them. */
export function FilterSettings({ agent = false }: { agent?: boolean }) {
  const lf = useLeadCols();
  const all = leadFilters(lf, agent);
  const top = topFilters(lf, agent);
  const rest = all.filter((f) => !top.includes(f.id));
  const groups = [...new Set(rest.map((f) => f.group))];
  const toggle = (id: string) => saveTopFilters(top.includes(id) ? top.filter((x) => x !== id) : [...top, id], agent);
  const move = (from: number, to: number) => saveTopFilters(movedTo(top, from, to), agent);
  const sort = useDragSort(move);
  const row = (f: LeadFilter, i = -1) => (
    <div key={f.id} className={`lv-to-row ${i >= 0 && sort.dragging === i ? "drag" : ""}`} {...(i >= 0 && sort.row(i))}>
      {i >= 0 && <span className="oe-grip" {...sort.handle(i)}><GripVerticalIcon size={13} /></span>}
      <label className="fs-name"><input type="checkbox" className="cb" checked={i >= 0} onChange={() => toggle(f.id)} aria-label={`${f.label} above the table`} />
        <span className="fs-ico"><FilterIcon id={f.id} field={f.field} size={13} /></span><span className="fs-t">{f.label}</span></label>
      {i >= 0 && (
        <span className="row nowrap" style={{ gap: 2 }}>
          <button type="button" className="lv-to-btn" aria-label={`Move ${f.label} left`} title="Move left" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUpIcon size={13} /></button>
          <button type="button" className="lv-to-btn" aria-label={`Move ${f.label} right`} title="Move right" disabled={i === top.length - 1} onClick={() => move(i, i + 1)}><ArrowDownIcon size={13} /></button>
        </span>
      )}
    </div>
  );
  return (
    <div className="fs">
      <section className="fs-box">
        <div className="fs-h"><b>Above the table</b><span className="lv-tab-n">{top.length}</span>
          {lf.top && <button type="button" className="link xs ml-auto" onClick={() => saveLeadCols({ top: undefined })}><RotateCcwIcon size={11} style={{ verticalAlign: -1 }} /> Reset</button>}</div>
        <div className="lv-to-row fixed"><LockIcon size={13} /> <span style={{ flex: 1 }}>Search by name, phone or email</span><span className="xs muted">fixed</span></div>
        {top.map((id, i) => row(all.find((f) => f.id === id)!, i))}
        {!top.length && <div className="small muted fs-none">Tick a filter to bring it up here.</div>}
        {top.length > 6 && <div className="xs muted fs-none">4 to 6 filters fit best on a laptop.</div>}
      </section>
      <section className="fs-box">
        <div className="fs-h"><b>Only in “More filters”</b><span className="lv-tab-n">{rest.length}</span><span className="xs muted">tick to bring it above the table</span></div>
        {groups.map((g) => <div key={g} className="fs-g"><div className="fs-gt">{g}</div><div className="fs-list">{rest.filter((f) => f.group === g).map((f) => row(f))}</div></div>)}
        {!rest.length && <div className="small muted fs-none">Every filter is above the table.</div>}
      </section>
    </div>
  );
}
