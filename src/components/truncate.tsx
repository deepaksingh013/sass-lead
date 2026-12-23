"use client";

import { uiZoom } from "@/lib/ui-zoom";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Shows text on one line and cuts it with "…" when it is too long. Hovering (or focusing) a cut text shows
 * the full text in a tooltip, so long data never breaks the layout.
 */
export function Truncate({ text, max = 200, className = "", style, children }: { text: string; max?: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const show = () => {
    const el = ref.current;
    if (!el || el.scrollWidth <= el.clientWidth + 1) return; // fits: no tooltip needed
    const r = el.getBoundingClientRect();
    const below = r.top < 90;
    const z = uiZoom();
    setTip({ x: Math.min(r.left, window.innerWidth - 340) / z, y: (below ? r.bottom + 6 : r.top - 6) / z, below });
  };
  return (
    <>
      <span ref={ref} className={`trunc ${className}`} style={{ maxWidth: max, ...style }} tabIndex={-1}
        onMouseEnter={show} onMouseLeave={() => setTip(null)} onFocus={show} onBlur={() => setTip(null)}>
        {children ?? text}
      </span>
      {tip && typeof document !== "undefined" && createPortal(
        <div className="tip" role="tooltip" style={{ left: tip.x, top: tip.y, transform: tip.below ? undefined : "translateY(-100%)" }}>{text}</div>,
        document.body,
      )}
    </>
  );
}
