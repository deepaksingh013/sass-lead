"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeftIcon, FilterXIcon, PinIcon, SearchIcon, Settings2Icon, XIcon } from "lucide-react";
import { Modal, Toggle } from "./interactive";
import { FilterBody, FilterIcon, FilterSettings, type LeadValues } from "./field-filter";
import { filterText, isOn, type FilterField, type FilterValue } from "@/lib/lead-filters";
import { saveTopFilters, topFilters, useLeadCols, type LeadFilter } from "@/lib/lead-fields";

export interface ShownFilter extends Omit<LeadFilter, "field"> { field: FilterField; value?: FilterValue }

const plural = (n: number, one: string) => `${n.toLocaleString("en-IN")} ${one}${n === 1 ? "" : "s"}`;

/** Filters that are on, one chip each: click to change it, × to remove it. `after` stays on the line of the last chip. */
export function FilterChips({ list, onOpen, onRemove, after }: { list: ShownFilter[]; onOpen: (id: string) => void; onRemove: (id: string) => void; after?: ReactNode }) {
  return list.map((f, i) => (
    <span key={f.id} className="fon-pair">
      <span className="fchip">
        <button type="button" className="fchip-t" title="Change this filter" onClick={() => onOpen(f.id)}><span>{f.label}</span> <b>{filterText(f.field, f.value)}</b></button>
        <button type="button" className="fchip-x" aria-label={`Remove ${f.label} filter`} title="Remove" onClick={() => onRemove(f.id)}><XIcon size={13} /></button>
      </span>
      {i === list.length - 1 && after}
    </span>
  ));
}

/**
 * "More filters": every filter in one popup. Filters on the left, what can be picked in the chosen one on the right.
 * The table behind changes at once, so there is nothing to apply. Filter settings (what sits above the table) are in here too.
 */
export function AllFilters({ filters, start, values, found, agent, admin, onChange, onClear, onClose }: {
  filters: ShownFilter[];
  /** filter to open on */
  start?: string;
  values: (id: string) => LeadValues;
  /** leads that match now */
  found: number;
  agent: boolean; admin: boolean;
  onChange: (id: string, v: FilterValue) => void; onClear: () => void; onClose: () => void;
}) {
  const lf = useLeadCols();
  const top = topFilters(lf, agent);
  const applied = filters.filter((f) => isOn(f.value));
  const [at, setAt] = useState(start ?? applied[0]?.id ?? filters[0].id);
  const [find, setFind] = useState("");
  const [setup, setSetup] = useState(false);
  const nav = useRef<HTMLDivElement>(null);
  const cur = filters.find((f) => f.id === at) ?? filters[0];
  const t = find.trim().toLowerCase();
  /** "villa" also finds Property type: the option it has is shown under its name */
  const optionOf = (f: ShownFilter) => (f.field.options ?? []).map((o) => f.field.look?.[o]?.label ?? o).find((o) => o.toLowerCase().includes(t));
  const shown = !t ? filters : filters.filter((f) => f.label.toLowerCase().includes(t) || optionOf(f));
  const groups = [...new Set(shown.map((f) => f.group))];
  const pinned = top.includes(cur.id);
  // the chosen filter stays in view, also when its row grows or the chips above take some room
  useLayoutEffect(() => { nav.current?.querySelector(".cur")?.scrollIntoView({ block: "nearest" }); }, [cur.id, isOn(cur.value), applied.length, setup]);
  // ↑ ↓ go through the filters, right from the start
  useEffect(() => { nav.current?.querySelector<HTMLElement>(".cur")?.focus({ preventScroll: true }); }, []);
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = shown[shown.findIndex((f) => f.id === cur.id) + (e.key === "ArrowDown" ? 1 : -1)];
    if (next) { setAt(next.id); nav.current?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus(); }
  };

  if (setup) return (
    <Modal open size="af" onClose={onClose} title="Filter settings" sub="Choose the filters that show above the table, and their order"
      footer={<><button className="btn" onClick={() => setSetup(false)}><ArrowLeftIcon size={15} /> Back to filters</button><button className="btn primary ml-auto" onClick={onClose}>Done</button></>}>
      <div className="af-set">
        <FilterSettings agent={agent} />
        {admin && <div className="xs muted af-note">Need another filter? Add a field in <Link className="link" href="/setup/fields">Customer Fields</Link>. Its filter comes here by itself.</div>}
      </div>
    </Modal>
  );
  return (
    <Modal open size="af" onClose={onClose} title={<>Filters{applied.length > 0 && <span className="af-n">{applied.length} applied</span>}</>} sub="Pick a filter on the left, then tick what you want to see"
      footer={<>
        <button className="btn ghost af-setb" onClick={() => setSetup(true)} title="Choose which filters show above the table"><Settings2Icon size={15} /> <span>Filter settings</span></button>
        <button className="btn ml-auto" disabled={!applied.length} onClick={onClear}><FilterXIcon size={15} /> Clear filters</button>
        <button className="btn primary af-show" onClick={onClose}>{found ? `Show ${plural(found, "lead")}` : "No lead matches"}</button>
      </>}>
      {applied.length > 0 && <div className="fon"><FilterChips list={applied} onOpen={(id) => { setFind(""); setAt(id); }} onRemove={(id) => onChange(id, {})} /></div>}
      <div className="af-panes">
        <div className="af-nav">
          <label className="af-find"><SearchIcon size={14} />
            <input value={find} aria-label="Find a filter" placeholder="Find a filter…" onChange={(e) => setFind(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Escape" && find) { e.stopPropagation(); setFind(""); } else if (e.key === "Enter" && shown[0]) setAt(shown[0].id); }} />
            {find && <button type="button" aria-label="Clear search" onClick={() => setFind("")}><XIcon size={13} /></button>}
          </label>
          <div className="af-list" ref={nav} role="tablist" aria-orientation="vertical" aria-label="Filters" onKeyDown={keys}>
            {groups.map((g) => (
              <div key={g} role="presentation">
                <div className="af-gt">{g}</div>
                {shown.filter((f) => f.group === g).map((f) => {
                  const on = isOn(f.value), many = f.value?.in?.length ?? 0;
                  const under = on ? filterText(f.field, f.value) : t && !f.label.toLowerCase().includes(t) ? `has “${optionOf(f)}”` : "";
                  return (
                    <button key={f.id} type="button" role="tab" data-id={f.id} aria-selected={f.id === cur.id} className={`af-it ${f.id === cur.id ? "cur" : ""} ${on ? "on" : ""}`} onClick={() => setAt(f.id)}>
                      <span className="af-ico"><FilterIcon id={f.id} field={f.field} size={15} /></span>
                      <span className="af-t"><span className="af-l">{f.label}</span>{under && <span className="af-v">{under}</span>}</span>
                      {on ? <span className="af-c">{many || 1}</span> : top.includes(f.id) && <span className="af-pinned" title="Above the table"><PinIcon size={11} /></span>}
                    </button>
                  );
                })}
              </div>
            ))}
            {!shown.length && <div className="sel-empty">No filter for “{find}”</div>}
          </div>
        </div>
        <div className="af-main" role="tabpanel" aria-label={cur.label}>
          <div className="af-h">
            <div className="af-ht"><b>{cur.label}</b>{isOn(cur.value) && <button type="button" className="link xs" onClick={() => onChange(cur.id, {})}>Clear</button>}</div>
            <label className="af-pin"><Toggle key={`${cur.id}${pinned}`} on={pinned} label={`${cur.label} above the table`} onChange={(v) => saveTopFilters(v ? [...top, cur.id] : top.filter((x) => x !== cur.id), agent)} /><span>Show above table</span></label>
          </div>
          <div className="af-opts"><FilterBody key={cur.id} field={cur.field} value={cur.value ?? {}} onChange={(v) => onChange(cur.id, v)} data={values(cur.id)} onClose={() => {}} /></div>
        </div>
      </div>
    </Modal>
  );
}
