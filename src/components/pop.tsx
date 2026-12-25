"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { uiZoom } from "@/lib/ui-zoom";
import { movesTrigger } from "./select";

/** Popup under (or above) a button, always inside the window. Looks and closes like the app's dropdowns. */
export function Pop({ anchor, open, onClose, width = 250, height = 340, className = "", children }: {
  anchor: RefObject<HTMLElement | null>; open: boolean; onClose: () => void;
  /** wanted size; it shrinks to the room on the screen */
  width?: number; height?: number; className?: string; children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; up: boolean; width: number; maxHeight: number } | null>(null);
  useLayoutEffect(() => {
    const r = open ? anchor.current?.getBoundingClientRect() : null;
    if (!r) return;
    const z = uiZoom(), vw = window.innerWidth / z, vh = window.innerHeight / z;
    const below = vh - r.bottom / z - 14, above = r.top / z - 14;
    const up = below < height && above > below;
    const w = Math.min(width, vw - 20);
    setPos({ left: Math.max(10, Math.min(r.left / z, vw - w - 10)), top: (up ? r.top / z - 6 : r.bottom / z + 6), up, width: w, maxHeight: Math.max(160, up ? above : below) });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (e.type === "scroll" && (!movesTrigger(e, anchor.current) || box.current?.contains(e.target as Node))) return;
      // a phone's keyboard opening for an input inside the popup also resizes the window
      if (e.type === "resize" && box.current?.contains(document.activeElement)) return;
      onClose();
    };
    // Esc closes only this popup, not the dialog it was opened from
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); anchor.current?.focus(); } };
    window.addEventListener("resize", away); window.addEventListener("scroll", away, true); window.addEventListener("keydown", key, true);
    return () => { window.removeEventListener("resize", away); window.removeEventListener("scroll", away, true); window.removeEventListener("keydown", key, true); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open || !pos) return null;
  return createPortal(
    <>
      <div className="sel-scrim" onMouseDown={onClose} />
      <div ref={box} className={`sel-pop pop-box ${className}`} style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight, transform: pos.up ? "translateY(-100%)" : undefined }}>{children}</div>
    </>,
    document.body,
  );
}
