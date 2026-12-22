"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  ArrowRight, AtSign, AudioLines, BellRing, Building2, CalendarCheck, CalendarClock, Camera, Car, CopyCheck, FileBarChart, FileSpreadsheet,
  GraduationCap, Headset, LayoutDashboard, Mail, MapPin, Megaphone, MessageCircle, Network, PhoneCall, Plug, ShieldCheck, SlidersHorizontal,
  Smartphone, Sparkles, Stethoscope, Sun, Tags, TrendingUp, Upload, UserMinus, Users, X, Zap, ZoomIn, type LucideIcon,
} from "lucide-react";
import type { Hotspot, Shot } from "./content";

const ICONS: Record<string, LucideIcon> = {
  ArrowRight, AtSign, AudioLines, BellRing, Building2, CalendarCheck, CalendarClock, Camera, Car, CopyCheck, FileBarChart, FileSpreadsheet,
  GraduationCap, Headset, LayoutDashboard, Mail, MapPin, Megaphone, MessageCircle, Network, PhoneCall, Plug, ShieldCheck, SlidersHorizontal,
  Smartphone, Sparkles, Stethoscope, Sun, Tags, TrendingUp, Upload, UserMinus, Users, Zap,
};
export function Icon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const I = ICONS[name] ?? Sparkles;
  return <I size={size} className={className} aria-hidden="true" />;
}

/* ---------- zoomable screenshots ---------- */
const ZoomCtx = createContext<(s: Shot) => void>(() => {});
export const useZoom = () => useContext(ZoomCtx);

export function ZoomProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState<Shot | null>(null);
  const close = useCallback(() => setOpen(null), []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open, close]);
  return (
    <ZoomCtx.Provider value={setOpen}>
      {children}
      {open && (
        <div className="lx-zoom" role="dialog" aria-modal="true" aria-label={open.alt} onClick={close}>
          <button className="lx-zoom-x" aria-label="Close" onClick={close}><X size={20} /></button>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={open.src} alt={open.alt} width={1800} height={1125} />
            <figcaption>{open.alt}</figcaption>
          </figure>
        </div>
      )}
    </ZoomCtx.Provider>
  );
}

/* ---------- browser frame with optional hotspots ---------- */
export function Browser({ shot, hotspots, url = "app.leadpilot.in", eager, className = "", tilt }: {
  shot: Shot; hotspots?: Hotspot[]; url?: string; eager?: boolean; className?: string; tilt?: boolean;
}) {
  const zoom = useZoom();
  const [active, setActive] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  // gentle 3D tilt that follows the pointer
  const onMove = (e: React.PointerEvent) => {
    if (!tilt || !ref.current || e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty("--rx", `${(-y * 4).toFixed(2)}deg`);
    ref.current.style.setProperty("--ry", `${(x * 5).toFixed(2)}deg`);
  };
  const onLeave = () => { ref.current?.style.setProperty("--rx", "0deg"); ref.current?.style.setProperty("--ry", "0deg"); setActive(null); };
  return (
    <div ref={ref} className={`lx-browser ${tilt ? "tilt" : ""} ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="lx-browser-bar">
        <span className="lx-dots"><i /><i /><i /></span>
        <span className="lx-url">{url}</span>
        <button className="lx-zoom-btn" onClick={() => zoom(shot)} aria-label={`Zoom: ${shot.alt}`}><ZoomIn size={14} /> Zoom</button>
      </div>
      <div className="lx-browser-body">
        <img src={shot.src} alt={shot.alt} width={1800} height={1125} loading={eager ? "eager" : "lazy"} decoding="async" onClick={() => zoom(shot)} />
        {hotspots?.map((h, i) => (
          <button
            key={i}
            className={`lx-hot ${active === i ? "on" : ""} ${h.x > 70 ? "left" : ""}`}
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(active === i ? null : i)}
            aria-label={`${i + 1}. ${h.title}`}
          >
            <span className="lx-hot-dot">{i + 1}</span>
            <span className="lx-hot-tip" role="tooltip"><b>{h.title}</b>{h.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** a number that counts up the first time it scrolls into view */
export function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || to === 0) return;
    setN(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (t: number) => { const p = Math.min(1, (t - start) / 1200); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{n}{suffix}</span>;
}

export function SectionHead({ eyebrow, title, text, center, light, as: H = "h2" }: { eyebrow: string; title: React.ReactNode; text?: string; center?: boolean; light?: boolean; as?: "h1" | "h2" }) {
  return (
    <div className={`lx-head ${center ? "center" : ""} ${light ? "light" : ""}`} data-reveal>
      <span className="lx-eyebrow">{eyebrow}</span>
      <H className="lx-h2">{title}</H>
      {text && <p>{text}</p>}
    </div>
  );
}
