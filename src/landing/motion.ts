"use client";

import { useEffect, type RefObject } from "react";

/**
 * Scroll animations for the landing page (GSAP + ScrollTrigger, loaded lazily).
 * - [data-reveal]        fades/slides in once when it enters the viewport
 * - [data-stagger]       its children reveal one after another
 * - [data-speed="0.2"]   gentle parallax
 * - .lx-hero-shot        hero dashboard flattens from a 3D tilt as you scroll
 * - .lx-journey          pinned horizontal timeline on desktop
 * - .lx-progress > i     reading progress bar
 * Everything is skipped for prefers-reduced-motion; content is visible without JS.
 * Pass the current path as `page` so triggers are rebuilt after client-side navigation.
 */
export function useLandingMotion(root: RefObject<HTMLElement | null>, page = "") {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let revert = () => {};
    let dead = false;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia();

      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", desktop: "(min-width: 1024px)" },
        (ctx) => {
          const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
          const q = <T extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll<T & Element>(s)) as T[];

          // progress bar works even with reduced motion (it is not decorative motion)
          const bar = el.querySelector<HTMLElement>(".lx-progress > i");
          if (bar) {
            ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => { bar.style.transform = `scaleX(${s.progress})`; } });
          }
          if (!motion) return;

          q("[data-reveal]").forEach((n) => {
            gsap.from(n, { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: n, start: "top 88%", once: true } });
          });
          q("[data-stagger]").forEach((wrap) => {
            gsap.from(wrap.children, { y: 30, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: wrap, start: "top 85%", once: true } });
          });
          q<HTMLElement>("[data-speed]").forEach((n) => {
            const s = Number(n.dataset.speed || 0.15);
            gsap.to(n, { yPercent: -s * 100, ease: "none", scrollTrigger: { trigger: n, start: "top bottom", end: "bottom top", scrub: true } });
          });

          const shotEl = el.querySelector(".lx-hero-shot");
          if (shotEl) {
            gsap.fromTo(shotEl, { rotateX: 24, scale: 0.9, y: 40 }, {
              rotateX: 0, scale: 1, y: 0, ease: "none",
              scrollTrigger: { trigger: shotEl, start: "top 95%", end: "top 25%", scrub: 0.6 },
            });
          }

          // big words that light up as you scroll
          q(".lx-glow-words").forEach((p) => {
            gsap.fromTo(p.querySelectorAll("span"), { opacity: 0.18 }, { opacity: 1, stagger: 0.08, ease: "none", scrollTrigger: { trigger: p, start: "top 80%", end: "bottom 45%", scrub: true } });
          });

          if (desktop) {
            const journey = el.querySelector<HTMLElement>(".lx-journey");
            const track = el.querySelector<HTMLElement>(".lx-journey-track");
            if (journey && track) {
              const dist = () => Math.max(0, track.scrollWidth - track.clientWidth);
              gsap.to(track, {
                x: () => -dist(), ease: "none",
                scrollTrigger: { trigger: journey, start: "top top", end: () => `+=${dist() + 200}`, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
              });
              journey.classList.add("pinned");
            }
          }
          // undo the pinned layout when leaving desktop or the page
          return () => el.querySelector(".lx-journey")?.classList.remove("pinned");
        },
      );
      // images load late → recalc positions
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);
      revert = () => { window.removeEventListener("load", refresh); mm.revert(); };
    })();

    return () => { dead = true; revert(); };
  }, [root, page]); // re-run for each page: the shell stays mounted while pages change
}
