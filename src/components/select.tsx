"use client";

import { uiZoom } from "@/lib/ui-zoom";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";

export type SelectOption = string | { value: string; label: string; sub?: string; dot?: string; disabled?: boolean };

/** Only a scroll that actually moves the trigger (the page or a box around it) should close a popup. */
export const movesTrigger = (e: Event, el: Element | null) => { const t = e.target; return !el || t === document || t === window || (t instanceof Node && t.contains(el)); };

const norm = (o: SelectOption) => (typeof o === "string" ? { value: o, label: o } : o);

/**
 * The one dropdown used across the app: clean trigger, popup with search (when there are 4+ options),
 * check mark on the chosen item, keyboard support. Works controlled (value) or uncontrolled (defaultValue).
 */
export function Select({
  options, value, defaultValue, onChange, placeholder = "Choose…", label, width, style, disabled, searchPlaceholder, className = "", ariaLabel,
}: {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  placeholder?: string;
  /** Inline label shown before the value, e.g. "Assigned to  Anyone". */
  label?: string;
  width?: number | string;
  style?: CSSProperties;
  disabled?: boolean;
  searchPlaceholder?: string;
  className?: string;
  ariaLabel?: string;
}) {
  const opts = useMemo(() => options.map(norm), [options]);
  const [inner, setInner] = useState(defaultValue ?? (value === undefined ? opts[0]?.value ?? "" : ""));
  const current = value ?? inner;
  const chosen = opts.find((o) => o.value === current);

  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const searchable = opts.length >= 4;

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? opts.filter((o) => (o.label + " " + (o.sub ?? "")).toLowerCase().includes(t)) : opts;
  }, [opts, q]);

  const place = () => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    const want = Math.min(320, 52 + opts.length * 36);
    const up = r.bottom + want > window.innerHeight - 8 && r.top > want;
    const z = uiZoom();
    setPos({ left: r.left / z, top: (up ? r.top - 6 : r.bottom + 6) / z, width: Math.max(r.width / z, 200), up });
  };
  useLayoutEffect(() => { if (open) place(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    setQ(""); setHi(Math.max(0, opts.findIndex((o) => o.value === current)));
    setTimeout(() => (searchable ? search.current?.focus() : list.current?.focus()), 0);
    const close = (e: Event) => { if (e.type === "scroll" && !movesTrigger(e, trigger.current)) return; setOpen(false); };
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => { window.removeEventListener("resize", close); window.removeEventListener("scroll", close, true); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setHi(0); }, [q]);
  useEffect(() => { list.current?.querySelector(`[data-i="${hi}"]`)?.scrollIntoView({ block: "nearest" }); }, [hi]);

  const pick = (v: string) => { if (value === undefined) setInner(v); onChange?.(v); setOpen(false); trigger.current?.focus(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(shown.length - 1, h + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); const o = shown[hi]; if (o && !o.disabled) pick(o.value); }
    else if (e.key === "Escape" || e.key === "Tab") { setOpen(false); }
  };

  return (
    <>
      <button
        ref={trigger} type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-label={ariaLabel ?? label}
        className={`ddsel ${label ? "sel-labeled" : ""} ${label && current !== opts[0]?.value ? "on" : ""} ${open ? "open" : ""} ${className}`}
        style={{ width, ...style }}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => { if (["ArrowDown", "Enter", " "].includes(e.key) && !open) { e.preventDefault(); setOpen(true); } }}
      >
        {label && <span className="sel-label">{label}</span>}
        {chosen?.dot && <span className="sel-dot" style={{ background: chosen.dot }} />}
        <span className={`sel-value ${chosen ? "" : "ph"}`}>{chosen?.label ?? placeholder}</span>
        <ChevronDownIcon size={15} className="sel-chev" />
      </button>

      {open && pos && createPortal(
        <>
          <div className="sel-scrim" onMouseDown={() => setOpen(false)} />
          <div className="sel-pop" role="listbox" style={{ left: pos.left, top: pos.top, minWidth: pos.width, transform: pos.up ? "translateY(-100%)" : undefined }} onKeyDown={onKey}>
            {searchable && (
              <div className="sel-search">
                <SearchIcon size={14} />
                <input ref={search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder ?? `Search ${label?.toLowerCase() ?? ""}…`.replace("  ", " ")} />
              </div>
            )}
            <div className="sel-list" ref={list} tabIndex={-1}>
              {shown.length === 0 && <div className="sel-empty">No match for “{q}”</div>}
              {shown.map((o, i) => (
                <button
                  key={o.value} type="button" data-i={i} role="option" aria-selected={o.value === current} disabled={o.disabled}
                  className={`sel-opt ${i === hi ? "hi" : ""} ${o.value === current ? "on" : ""}`}
                  onMouseEnter={() => setHi(i)} onClick={() => pick(o.value)}
                >
                  {o.dot && <span className="sel-dot" style={{ background: o.dot }} />}
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="sel-opt-l">{o.label}</span>
                    {o.sub && <span className="sel-opt-s">{o.sub}</span>}
                  </span>
                  {o.value === current && <CheckIcon size={15} className="sel-check" />}
                </button>
              ))}
            </div>
          </div>
        </>,
        document.body,
      )}
    </>
  );
}

/**
 * Dropdown with checkboxes: pick several values. Trigger shows "Label  All" / "Label  New, Pending" / "Label  3 selected".
 * Empty selection means "all".
 */
export function MultiSelect({
  label, options, value, onChange, allLabel = "All", searchPlaceholder,
}: {
  label: string;
  options: { value: string; label: string; sub?: string; dot?: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  allLabel?: string;
  searchPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const shown = options.filter((o) => !q.trim() || (o.label + " " + (o.sub ?? "")).toLowerCase().includes(q.trim().toLowerCase()));
  const chosen = options.filter((o) => value.includes(o.value));
  const text = !chosen.length ? allLabel : chosen.length <= 2 ? chosen.map((o) => o.label).join(", ") : `${chosen.length} selected`;

  useLayoutEffect(() => {
    if (!open) return;
    const r = trigger.current?.getBoundingClientRect(); if (!r) return;
    const want = Math.min(380, 110 + options.length * 36);
    const up = r.bottom + want > window.innerHeight - 8 && r.top > want;
    const z = uiZoom();
    setPos({ left: r.left / z, top: (up ? r.top - 6 : r.bottom + 6) / z, width: Math.max(r.width / z, 240), up });
  }, [open, options.length]);
  useEffect(() => {
    if (!open) return;
    setQ("");
    const close = (e: Event) => { if (e.type === "scroll" && !movesTrigger(e, trigger.current)) return; setOpen(false); };
    window.addEventListener("resize", close); window.addEventListener("scroll", close, true);
    return () => { window.removeEventListener("resize", close); window.removeEventListener("scroll", close, true); };
  }, [open]);

  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);

  return (
    <>
      <button ref={trigger} type="button" aria-haspopup="listbox" aria-expanded={open}
        className={`ddsel sel-labeled ${chosen.length ? "on" : ""} ${open ? "open" : ""}`} onClick={() => setOpen(!open)}>
        <span className="sel-label">{label}</span>
        {chosen.length === 1 && chosen[0].dot && <span className="sel-dot" style={{ background: chosen[0].dot }} />}
        <span className="sel-value">{text}</span>
        <ChevronDownIcon size={15} className="sel-chev" />
      </button>
      {open && pos && createPortal(
        <>
          <div className="sel-scrim" onMouseDown={() => setOpen(false)} />
          <div ref={pop} className="sel-pop" role="listbox" aria-multiselectable style={{ left: pos.left, top: pos.top, minWidth: pos.width, transform: pos.up ? "translateY(-100%)" : undefined }}
            onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
            {options.length >= 5 && (
              <div className="sel-search"><SearchIcon size={14} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder ?? `Search ${label.toLowerCase()}…`} /></div>
            )}
            <div className="sel-list">
              {shown.length === 0 && <div className="sel-empty">No match for “{q}”</div>}
              {shown.map((o) => {
                const on = value.includes(o.value);
                return (
                  <button key={o.value} type="button" role="option" aria-selected={on} className={`sel-opt ms-opt ${on ? "on" : ""}`} onClick={() => toggle(o.value)}>
                    <span className={`ms-box ${on ? "on" : ""}`}>{on && <CheckIcon size={12} />}</span>
                    {o.dot && <span className="sel-dot" style={{ background: o.dot }} />}
                    <span className="sel-opt-l" style={{ flex: 1 }}>{o.label}</span>
                    {o.sub && <span className="xs muted">{o.sub}</span>}
                  </button>
                );
              })}
            </div>
            <div className="ms-foot">
              <button type="button" className="link xs" onClick={() => onChange(options.map((o) => o.value))}>Select all</button>
              <button type="button" className="link xs" onClick={() => onChange([])}>Clear</button>
              <button type="button" className="btn primary xs ml-auto" onClick={() => setOpen(false)}>Done</button>
            </div>
          </div>
        </>,
        document.body,
      )}
    </>
  );
}
