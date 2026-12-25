"use client";

import { uiZoom } from "@/lib/ui-zoom";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, XIcon } from "lucide-react";

/* ---------------- Toggle ---------------- */
export function Toggle({ on: initial = false, onChange, label }: { on?: boolean; onChange?: (v: boolean) => void; label?: string }) {
  const [on, setOn] = useState(initial);
  // follow the value from outside when it changes, e.g. when the saved settings arrive after a reload
  const [was, setWas] = useState(initial);
  if (was !== initial) { setWas(initial); setOn(initial); }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`toggle ${on ? "on" : ""}`}
      onClick={() => {
        setOn(!on);
        onChange?.(!on);
      }}
    />
  );
}

export function ToggleRow({ on, children, sub }: { on?: boolean; children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="toggle-row">
      <Toggle on={on} />
      <div>
        <div>{children}</div>
        {sub && <div className="xs muted">{sub}</div>}
      </div>
    </div>
  );
}

/* ---------------- Chips ---------------- */
export function Chips({ options, value, multi = false, soft = false, onChange }: {
  options: string[]; value?: string | string[]; multi?: boolean; soft?: boolean; onChange?: (v: string[]) => void;
}) {
  const init = Array.isArray(value) ? value : value ? [value] : [options[0]];
  const [sel, setSel] = useState<string[]>(init);
  const toggle = (o: string) => {
    const next = multi ? (sel.includes(o) ? sel.filter((x) => x !== o) : [...sel, o]) : [o];
    setSel(next);
    onChange?.(next);
  };
  return (
    <div className="tabs">
      {options.map((o) => (
        <button key={o} type="button" className={`chip ${sel.includes(o) ? (soft ? "soft-on" : "on") : ""}`} onClick={() => toggle(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

/** Tabs with panels: renders the chips and the active child panel */
export function TabPanels({ tabs, children }: { tabs: string[]; children: ReactNode[] }) {
  const [i, setI] = useState(0);
  return (
    <>
      <div className="tabs">
        {tabs.map((t, idx) => (
          <button key={t} className={`chip ${i === idx ? "on" : ""}`} onClick={() => setI(idx)}>{t}</button>
        ))}
      </div>
      {children[i]}
    </>
  );
}

/* ---------------- Modal / Drawer ---------------- */
function useEsc(onClose: () => void) {
  // one listener for the whole time: swapped on a re-render during the key press itself, it would miss that Esc
  const latest = useRef(onClose);
  useEffect(() => { latest.current = onClose; });
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") latest.current(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
}

export function Modal({ open, onClose, title, sub, footer, children, size = "" }: {
  open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; footer?: ReactNode; children: ReactNode; size?: "" | "sm" | "lg" | "af";
}) {
  useEsc(onClose);
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size}`} role="dialog" aria-modal="true">
        <div className="modal-h">
          <div>
            <h3>{title}</h3>
            {sub && <div className="small muted" style={{ marginTop: 2 }}>{sub}</div>}
          </div>
          <button className="x" onClick={onClose} aria-label="Close"><XIcon size={14} /></button>
        </div>
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, sub, footer, children }: {
  open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; footer?: ReactNode; children: ReactNode;
}) {
  useEsc(onClose);
  if (!open) return null;
  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <aside className="drawer">
        <div className="modal-h">
          <div>
            <h3>{title}</h3>
            {sub && <div className="small muted" style={{ marginTop: 2 }}>{sub}</div>}
          </div>
          <button className="x" onClick={onClose} aria-label="Close"><XIcon size={14} /></button>
        </div>
        <div className="modal-b" style={{ flex: 1 }}>{children}</div>
        {footer && <div className="modal-f" style={{ borderRadius: 0 }}>{footer}</div>}
      </aside>
    </>
  );
}

/* ---------------- Toasts ---------------- */
interface ToastItem { id: number; title: ReactNode; sub?: ReactNode; actions?: { label: string; onClick?: () => void; light?: boolean }[] }
const ToastCtx = createContext<(t: Omit<ToastItem, "id">) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);
  const push = useCallback((t: Omit<ToastItem, "id">) => {
    const id = ++idRef.current;
    setItems((s) => [...s, { ...t, id }]);
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 6000);
  }, []);
  const close = (id: number) => setItems((s) => s.filter((x) => x.id !== id));
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toast-wrap">
        {items.map((t) => (
          <div className="toast" key={t.id}>
            <span className="green" style={{ fontSize: 18 }}><CheckIcon size={14} /></span>
            <div style={{ flex: 1 }}>
              <div className="b">{t.title}</div>
              {t.sub && <div className="xs" style={{ color: "#cbd5e1" }}>{t.sub}</div>}
            </div>
            {t.actions?.map((a) => (
              <button key={a.label} className={`btn sm ${a.light ? "light" : ""}`} onClick={() => { a.onClick?.(); close(t.id); }}>
                {a.label}
              </button>
            ))}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/** Simple button that shows a toast — for static "Save" style actions */
export function ActionButton({ children, toast, sub, variant = "", size = "" }: { children: ReactNode; toast: string; sub?: string; variant?: string; size?: string }) {
  const push = useToast();
  return (
    <button className={`btn ${variant} ${size}`} onClick={() => push({ title: toast, sub })}>
      {children}
    </button>
  );
}

/* ---------------- Audio player (simulated) ---------------- */
const WAVE = Array.from({ length: 64 }, (_, i) => 8 + Math.round(Math.abs(Math.sin(i * 1.7) * 18 + Math.cos(i * 0.6) * 8)));

function toSec(t: string) {
  const [m, s] = t.split(":").map(Number);
  return m * 60 + s;
}
function toStr(n: number) {
  return `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
}

export function Player({ duration = "3:42", start = "1:12", speeds = ["1x", "1.5x"], extra }: { duration?: string; start?: string; speeds?: string[]; extra?: ReactNode }) {
  const total = toSec(duration);
  const [pos, setPos] = useState(toSec(start));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(speeds[0]);
  useEffect(() => {
    if (!playing) return;
    const rate = parseFloat(speed) || 1;
    const t = setInterval(() => setPos((p) => (p + rate >= total ? (setPlaying(false), total) : p + rate)), 1000);
    return () => clearInterval(t);
  }, [playing, speed, total]);
  const pct = pos / total;
  return (
    <div className="row nowrap" style={{ gap: 12 }}>
      <button className="play" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"}>{playing ? "❚❚" : "▶"}</button>
      <div className="wave" onClick={(e) => {
        const r = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
        setPos(Math.round(((e.clientX - r.left) / r.width) * total));
      }} style={{ cursor: "pointer" }}>
        {WAVE.map((h, i) => <i key={i} className={i / WAVE.length > pct ? "past" : ""} style={{ height: h }} />)}
      </div>
      <span className="small nowrap-text">{toStr(pos)} / {duration}</span>
      {speeds.map((s) => (
        <button key={s} className={`btn sm ${speed === s ? "soft" : ""}`} onClick={() => setSpeed(s)}>{s}</button>
      ))}
      {extra}
    </div>
  );
}

/* ---------------- Selection helper ---------------- */
export function useSelection(initial: string[] = []) {
  const [sel, setSel] = useState<Set<string>>(new Set(initial));
  return useMemo(
    () => ({
      sel,
      has: (id: string) => sel.has(id),
      toggle: (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; }),
      setAll: (ids: string[], on: boolean) => setSel(on ? new Set(ids) : new Set()),
      clear: () => setSel(new Set()),
      size: sel.size,
    }),
    [sel],
  );
}

/* ---------------- Drag to reorder ---------------- */
/** Drag the rows of a list into a new order with the mouse. Spread row(i) on each row and handle(i) on its dots. */
export function useDragSort(onMove: (from: number, to: number) => void) {
  const [drag, setDrag] = useState<number | null>(null);
  return {
    dragging: drag,
    row: (i: number) => ({
      onDragOver: (e: React.DragEvent) => { if (drag === null) return; e.preventDefault(); if (drag !== i) { onMove(drag, i); setDrag(i); } },
      onDrop: (e: React.DragEvent) => e.preventDefault(),
    }),
    handle: (i: number) => ({
      draggable: true, title: "Drag to reorder",
      onDragStart: (e: React.DragEvent) => { e.dataTransfer.effectAllowed = "move"; const row = e.currentTarget.parentElement; if (row) e.dataTransfer.setDragImage(row, 8, 12); setDrag(i); },
      onDragEnd: () => setDrag(null),
    }),
  };
}
/** the list with one item moved to another place */
export const movedTo = <T,>(list: T[], from: number, to: number) => { const next = [...list]; next.splice(to, 0, next.splice(from, 1)[0]); return next; };

/* ---------------- Dropdown menu ---------------- */
/**
 * Renders children in a layer above the page, lined up with an anchor element, so popups are never
 * cut off by a scrolling table. Flips upward near the bottom of the screen. Closes on page scroll.
 */
export function Floating({ anchor, open, onClose, children, estHeight = 260, contentRef }: {
  anchor: React.RefObject<HTMLElement | null>; open: boolean; onClose: () => void; children: ReactNode; estHeight?: number; contentRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const own = useRef<HTMLDivElement>(null);
  const box = contentRef ?? own;
  useLayoutEffect(() => { if (open && anchor.current) setRect(anchor.current.getBoundingClientRect()); }, [open, anchor]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (e.type === "scroll") { const t = e.target; const a = anchor.current; if (a && t !== document && t !== window && !(t instanceof Node && t.contains(a))) return; } onClose(); };
    // click outside (not on the button that opened it, not inside a dropdown list) or Esc closes it
    const down = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t || box.current?.contains(t) || anchor.current?.contains(t) || t.closest?.(".sel-pop, .sel-scrim, .float, .modal, .modal-back")) return;
      onClose();
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { window.removeEventListener("scroll", close, true); window.removeEventListener("resize", close); document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open || !rect || typeof document === "undefined") return null;
  const up = rect.bottom + estHeight > window.innerHeight - 8 && rect.top > estHeight;
  const z = uiZoom();
  return createPortal(
    <div className={`float ${up ? "up" : ""}`} style={{ position: "fixed", left: rect.left / z, top: rect.top / z, width: rect.width / z, height: rect.height / z, zIndex: 150, pointerEvents: "none" }}>
      <div ref={box} style={{ pointerEvents: "auto" }}>{children}</div>
    </div>,
    document.body,
  );
}

export type MenuItem =
  | { label: string; onClick: () => void; icon?: ReactNode; hint?: string; danger?: boolean; disabled?: boolean }
  | "divider";

/**
 * Dropdown menu. Items can have an icon, a small hint on the right, a red "danger" style and a disabled state;
 * "divider" draws a line between groups. An optional header shows what the menu is about (e.g. the lead).
 */
export function Menu({ trigger, items, header, width = 230 }: { trigger: ReactNode; items: MenuItem[]; header?: ReactNode; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { const t = e.target as Node; if (!ref.current?.contains(t) && !pop.current?.contains(t)) setOpen(false); };
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", h); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("keydown", k); };
  }, [open]);
  const rows = items.filter((it, i) => it !== "divider" || (i > 0 && items[i - 1] !== "divider"));
  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }} data-open={open || undefined}>
      <span onClick={() => setOpen(!open)}>{trigger}</span>
      <Floating anchor={ref} open={open} onClose={() => setOpen(false)} contentRef={pop} estHeight={(header ? 56 : 12) + rows.length * 36}>
        <div className="menu menu2" role="menu" style={{ width }}>
          {header && <div className="menu2-head">{header}</div>}
          {rows.map((it, i) => it === "divider"
            ? <div key={`d${i}`} className="menu2-div" role="separator" />
            : (
              <button key={it.label} role="menuitem" disabled={it.disabled} className={it.danger ? "danger" : ""} onClick={() => { setOpen(false); it.onClick(); }}>
                {it.icon !== undefined && <span className="menu2-ico">{it.icon}</span>}
                <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}>{it.label}</span>
                {it.hint && <span className="menu2-hint">{it.hint}</span>}
              </button>
            ))}
        </div>
      </Floating>
    </div>
  );
}
