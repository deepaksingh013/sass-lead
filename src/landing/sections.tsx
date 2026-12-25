"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Menu, Minus, Play, Sparkles, X } from "lucide-react";
import { SARVAM_LANGUAGES } from "@/lib/data";
import { addSetupRequest } from "@/lib/setup-requests";
import {
  AUTOPILOT, BRAND, COMPARE, FAQ, FEATURES, FOOTER, HOW, INDUSTRIES, INTEGRATIONS, JOURNEY, NAV_LINKS, PILLARS, PLANS, PLAN_TABLE,
  PRICING_FAQ, PROOF, R, ROLE_VIEWS, SHOWCASES, STATS, TOUR, shot, type Showcase,
} from "./content";
import { Browser, CountUp, Icon, SectionHead } from "./parts";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

/** where "Request a setup" sends its email — change to your sales address */
const CONTACT_EMAIL = "hello@leadpilot.app";

/* ---------------------------------------------------------------- top */

export function Announcement() {
  return (
    <div className="lx-announce">
      <span className="lx-pill">New</span>
      <span>Call transcripts in 23 Indian languages — Hinglish included.</span>
      <Link href={`${R.features}#calls`}>See how <ArrowRight size={13} /></Link>
    </div>
  );
}

export function Nav() {
  const path = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const on = (href: string) => path === href || path.startsWith(href + "/");
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);
  return (
    <header className={`lx-nav ${solid ? "solid" : ""} ${open ? "open" : ""}`}>
      <div className="lx-wrap lx-nav-in">
        <Link href={R.home} className="lx-logo" aria-label={`${BRAND.name} home`}><span className="lx-logo-mark" />{BRAND.name}</Link>
        <nav className="lx-nav-links" aria-label="Main">
          {NAV_LINKS.map((l) => <Link key={l.href} href={l.href} className={on(l.href) ? "on" : ""} aria-current={on(l.href) ? "page" : undefined}>{l.label}</Link>)}
        </nav>
        <div className="lx-nav-cta">
          <Link href="/login" className="lx-link">Log in</Link>
          <Link href={R.contact} className="lx-btn sm">Get started <ArrowRight size={14} /></Link>
          <button className="lx-burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </div>
      {open && (
        <div className="lx-mnav">
          {NAV_LINKS.map((l) => <Link key={l.href} href={l.href} className={on(l.href) ? "on" : ""} onClick={() => setOpen(false)}>{l.label}</Link>)}
          <Link href="/login" onClick={() => setOpen(false)}>Log in</Link>
          <Link href={R.contact} className="lx-btn" onClick={() => setOpen(false)}>Get started <ArrowRight size={15} /></Link>
        </div>
      )}
    </header>
  );
}

export function Hero() {
  return (
    <section className="lx-hero">
      <div className="lx-hero-bg" aria-hidden="true"><span className="b1" /><span className="b2" /><span className="b3" /><span className="grid" /></div>
      <HeroScene className="lx-hero-3d" />
      <div className="lx-wrap lx-hero-copy">
        <span className="lx-chip in" style={{ ["--d" as string]: "0s" }}><Sparkles size={13} /> {BRAND.tagline}</span>
        <h1 className="in" style={{ ["--d" as string]: ".08s" }}>
          Every lead called.<br /><em>Every follow-up kept.</em>
        </h1>
        <p className="in" style={{ ["--d" as string]: ".16s" }}>
          LeadPilot pulls leads from your Facebook &amp; Instagram ads, puts them in front of the right telecaller, records and
          transcribes every call in Indian languages, and makes sure no follow-up is ever missed.
        </p>
        <div className="lx-hero-cta in" style={{ ["--d" as string]: ".24s" }}>
          <Link href={R.contact} className="lx-btn lg">Get started <ArrowRight size={16} /></Link>
          <Link href={R.features} className="lx-btn ghost lg">Explore features</Link>
        </div>
        <Link href="/login" className="lx-demo-link in" style={{ ["--d" as string]: ".32s" }}><Play size={13} /> Open the live demo — no sign-up</Link>
      </div>

      <div className="lx-wrap lx-hero-stage">
        <div className="lx-hero-shot">
          <Browser shot={shot("dashboard", "LeadPilot dashboard: totals, completion rate, leads over time, status share, funnel and follow-ups")} eager />
        </div>
        <div className="lx-float f1" data-speed="0.35">
          <span className="lx-live" /><div><b>New Meta lead</b><span>Riya S. · Instagram form · just now</span></div>
        </div>
        <div className="lx-float f2" data-speed="0.2">
          <span className="lx-fi" style={{ background: "#eff6ff", color: "#2563eb" }}><Icon name="CalendarClock" size={16} /></span>
          <div><b>Follow-up due · 4:30 PM</b><span>Ravi Kulkarni · Call Back</span></div>
        </div>
        <div className="lx-float f3" data-speed="0.45">
          <span className="lx-fi" style={{ background: "#f5f3ff", color: "#7c3aed" }}><Icon name="AudioLines" size={16} /></span>
          <div><b>Transcript ready</b><span>Hinglish · 3:42 · AI notes added</span></div>
        </div>
        <div className="lx-float f4" data-speed="0.25">
          <div><span className="xs">AI suggests</span><b className="lx-status">Call Back · tomorrow 4:30</b></div>
          <span className="lx-confirm"><Check size={13} /> Confirm</span>
        </div>
        <div className="lx-float f5" data-speed="0.3">
          <span className="xs">Won this month</span>
          <b className="lx-big">186 <em>↑ 24.5%</em></b>
          <span className="lx-spark" aria-hidden="true">{[40, 55, 48, 62, 58, 70, 66, 82, 78, 92].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span>
        </div>
      </div>
    </section>
  );
}

export function Proof() {
  const items = [...PROOF, ...PROOF];
  return (
    <section className="lx-proof" aria-label="What LeadPilot handles">
      <p className="lx-proof-t">Built for Indian sales &amp; telecalling teams — real estate, education, insurance, loans, solar and more</p>
      <div className="lx-marquee"><div className="lx-marquee-track">{items.map((t, i) => <span key={i} aria-hidden={i >= PROOF.length}><Check size={14} /> {t}</span>)}</div></div>
    </section>
  );
}

export function Overview() {
  const words = "Leads are not lost because your team doesn't care. They are lost because the first call comes late, the follow-up is forgotten, and nobody knows what was said on the call.".split(" ");
  return (
    <section className="lx-section lx-overview" id="overview">
      <div className="lx-wrap">
        <span className="lx-eyebrow" data-reveal>Why LeadPilot</span>
        <p className="lx-glow-words">{words.map((w, i) => <span key={i}>{w} </span>)}</p>
        <div className="lx-pillars" data-stagger>
          {PILLARS.map((p) => (
            <article key={p.k} className="lx-pillar">
              <span className="lx-pillar-k">{p.k}</span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <ul>{p.points.map((x) => <li key={x}><Check size={14} /> {x}</li>)}</ul>
            </article>
          ))}
        </div>
        <div className="lx-stats" data-stagger>
          {STATS.map((s) => (
            <div key={s.label} className="lx-stat"><b><CountUp to={s.n} suffix={s.suffix} /></b><span>{s.label}</span></div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section className="lx-section" id="features">
      <div className="lx-wrap">
        <SectionHead eyebrow="Everything in one place" title={<>One CRM for the whole <em>lead-to-deal</em> journey</>} text="Every module your telecalling team needs — and nothing they have to work around. Click any card to see it in action." center />
        <div className="lx-bento" data-stagger>
          {FEATURES.map((f) => (
            <Link key={f.id} href={`${R.features}#${f.id}`} className={`lx-card ${f.size ?? ""}`}>
              <span className="lx-card-ico"><Icon name={f.icon} size={20} /></span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              <span className="lx-card-go">See it <ArrowUpRight size={14} /></span>
              {f.size === "lg" && <img className="lx-card-shot" src={f.id === "capture" ? "/landing/campaigns.webp" : "/landing/leads.webp"} alt="" loading="lazy" width={1800} height={1125} />}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Tour() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);
  return (
    <section className="lx-section lx-tour" id="tour">
      <div className="lx-wrap">
        <SectionHead eyebrow="Product tour" title={<>A day of work, <em>screen by screen</em></>} text="These are real LeadPilot screens. Scroll through the six places your team spends its day." />
        <div className="lx-tour-grid">
          <div className="lx-tour-steps">
            {TOUR.map((t, i) => (
              <div key={t.id} ref={(n) => { refs.current[i] = n; }} data-i={i} className={`lx-tour-step ${active === i ? "on" : ""}`}>
                <span className="lx-tour-n">{String(i + 1).padStart(2, "0")} · {t.label}</span>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
                <div className="lx-tour-mobile"><Browser shot={t.shot} /></div>
              </div>
            ))}
          </div>
          <div className="lx-tour-stage">
            <div className="lx-tour-sticky">
              <div className="lx-tour-tabs" role="tablist" aria-label="Tour screens">
                {TOUR.map((t, i) => (
                  <button key={t.id} role="tab" aria-selected={active === i} className={active === i ? "on" : ""}
                    onClick={() => refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" })}>{t.label}</button>
                ))}
              </div>
              <div className="lx-tour-frames">
                {TOUR.map((t, i) => (
                  <div key={t.id} className={`lx-tour-frame ${active === i ? "on" : ""}`} aria-hidden={active !== i}><Browser shot={t.shot} tilt /></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- showcases */

export function ShowcaseBlock({ s, flip }: { s: Showcase; flip?: boolean }) {
  const [i, setI] = useState(0);
  const cur = s.shots[i];
  return (
    <section className={`lx-section lx-show ${flip ? "flip" : ""}`} id={s.id}>
      <div className="lx-wrap lx-show-grid">
        <div className="lx-show-copy" data-reveal>
          <span className="lx-eyebrow">{s.eyebrow}</span>
          <h2>{s.title}</h2>
          <p className="lx-lead">{s.text}</p>
          <ul className="lx-bullets">
            {s.bullets.map((b) => <li key={b.t}><span className="lx-tick"><Check size={13} /></span><div><b>{b.t}</b><span>{b.d}</span></div></li>)}
          </ul>
        </div>
        <div className="lx-show-media" data-reveal>
          <Browser shot={cur} hotspots={i === 0 ? s.hotspots : undefined} tilt />
          {s.shots.length > 1 && (
            <div className="lx-thumbs" role="tablist" aria-label={`${s.eyebrow} screens`}>
              {s.shots.map((x, k) => (
                <button key={x.src} role="tab" aria-selected={i === k} className={i === k ? "on" : ""} onClick={() => setI(k)}>
                  <img src={x.src} alt="" width={180} height={112} loading="lazy" /><span>{x.alt}</span>
                </button>
              ))}
            </div>
          )}
          {i === 0 && s.hotspots && <p className="lx-hint">Hover or tap the numbered dots to see what each part does.</p>}
        </div>
      </div>
    </section>
  );
}

export function CallsBlock({ s }: { s: Showcase }) {
  const [i, setI] = useState(0);
  return (
    <section className="lx-section lx-dark lx-calls" id={s.id}>
      <div className="lx-dark-glow" aria-hidden="true" />
      <div className="lx-wrap">
        <SectionHead eyebrow={s.eyebrow} title={s.title} text={s.text} center light />
        <div className="lx-calls-grid">
          <div className="lx-calls-media" data-reveal>
            <Browser shot={s.shots[i]} hotspots={i === 0 ? s.hotspots : undefined} />
            <div className="lx-thumbs dark">
              {s.shots.map((x, k) => (
                <button key={x.src} className={i === k ? "on" : ""} aria-pressed={i === k} onClick={() => setI(k)}><img src={x.src} alt="" width={180} height={112} loading="lazy" /><span>{x.alt}</span></button>
              ))}
            </div>
          </div>
          <div className="lx-calls-side" data-stagger>
            {s.bullets.map((b) => <div key={b.t} className="lx-dcard"><b>{b.t}</b><span>{b.d}</span></div>)}
            <div className="lx-transcript" aria-label="Example transcript">
              <div className="lx-tline"><em>Agent · 0:06</em><span>Namaste, main Priya bol rahi hoon. Aapne 2BHK ke liye enquiry ki thi?</span></div>
              <div className="lx-tline c"><em>Customer · 0:12</em><span>Haan ji, Andheri East mein dekh raha hoon. <mark>Budget 1.2 Cr</mark> tak.</span></div>
              <div className="lx-tline ai"><em><Sparkles size={12} /> AI notes</em><span>Need: 2BHK east-facing · Location: Andheri East · Suggests <b>Call Back</b> tomorrow 4:30 PM</span></div>
            </div>
          </div>
        </div>
        <div className="lx-langs" data-reveal>
          <span className="lx-langs-t">Languages detected automatically</span>
          <div>{SARVAM_LANGUAGES.map((l) => <span key={l}>{l}</span>)}</div>
        </div>
      </div>
    </section>
  );
}

export function Autopilot() {
  return (
    <section className="lx-section lx-auto" id="autopilot">
      <div className="lx-wrap">
        <SectionHead eyebrow="On autopilot" title={<>The busywork <em>takes care of itself</em></>} text="These things happen on their own in LeadPilot — so your team spends its time talking to customers." center />
        <div className="lx-auto-grid" data-stagger>
          {AUTOPILOT.map((a, i) => (
            <div key={a.title} className="lx-auto-card" style={{ ["--i" as string]: i }}>
              <span className="lx-auto-ico"><Icon name={a.icon} size={18} /></span>
              <b>{a.title}</b><span>{a.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Integrations() {
  const groups = Array.from(new Set(INTEGRATIONS.map((x) => x.group)));
  return (
    <section className="lx-section lx-integ" id="integrations">
      <div className="lx-wrap lx-integ-grid">
        <div data-reveal>
          <span className="lx-eyebrow">Integrations</span>
          <h2>Plugs into the tools <em>you already use</em></h2>
          <p className="lx-lead">Connect your lead sources, conversations, calling and speech AI from the Settings screen — no developers needed.</p>
          <Link href={R.contact} className="lx-btn ghost">Set it up with us <ArrowRight size={15} /></Link>
        </div>
        <div className="lx-orbit" aria-label="Integrations">
          <div className="lx-orbit-core"><span className="lx-logo-mark big" /><b>{BRAND.name}</b></div>
          <div className="lx-orbit-ring r1" /><div className="lx-orbit-ring r2" />
          <div className="lx-integ-list" data-stagger>
            {groups.map((g) => (
              <div key={g} className="lx-integ-group">
                <span className="lx-integ-g">{g}</span>
                {INTEGRATIONS.filter((x) => x.group === g).map((x) => <span key={x.name} className="lx-integ-item"><Icon name={x.icon} size={15} /> {x.name}</span>)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function How() {
  return (
    <section className="lx-section lx-how" id="how">
      <div className="lx-wrap">
        <SectionHead eyebrow="How it works" title={<>Live in a day, <em>not a quarter</em></>} text="Four steps from signing up to your team working leads." center />
        <ol className="lx-how-list" data-stagger>
          {HOW.map((h) => (
            <li key={h.n} className="lx-how-step">
              <span className="lx-how-n">{h.n}</span>
              <span className="lx-how-ico"><Icon name={h.icon} size={20} /></span>
              <h3>{h.title}</h3><p>{h.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Journey() {
  return (
    <section className="lx-journey" id="journey" aria-label="A lead's journey through LeadPilot">
      <div className="lx-wrap lx-journey-head">
        <span className="lx-eyebrow">A lead&apos;s journey</span>
        <h2>From an Instagram form to a site visit — <em>without a single slip</em></h2>
      </div>
      <div className="lx-journey-track">
        {JOURNEY.map((j, i) => (
          <article key={i} className="lx-jcard" style={{ ["--c" as string]: j.tone }}>
            <span className="lx-jtime">{j.time}</span>
            <span className="lx-jdot" />
            <h3>{j.title}</h3>
            <p>{j.text}</p>
            <span className="lx-jn">{String(i + 1).padStart(2, "0")}</span>
          </article>
        ))}
        <article className="lx-jcard end"><h3>That&apos;s LeadPilot.</h3><p>Every step recorded, every hand-off visible.</p><Link href={R.contact} className="lx-btn">Get started <ArrowRight size={15} /></Link></article>
      </div>
    </section>
  );
}

export function RoleViews() {
  const [r, setR] = useState(ROLE_VIEWS[0].id);
  const cur = ROLE_VIEWS.find((x) => x.id === r)!;
  return (
    <section className="lx-section" id="roles-view">
      <div className="lx-wrap">
        <SectionHead eyebrow="Team collaboration" title={<>Built for <em>every seat</em> on your team</>} text="Each role sees what it needs — and nothing it shouldn't." center />
        <div className="lx-roles" data-reveal>
          <div className="lx-seg" role="tablist" aria-label="Roles">
            {ROLE_VIEWS.map((x) => <button key={x.id} role="tab" aria-selected={r === x.id} className={r === x.id ? "on" : ""} onClick={() => setR(x.id)}>{x.label}</button>)}
          </div>
          <div className="lx-roles-body" key={cur.id}>
            <div className="lx-roles-copy">
              <h3>{cur.title}</h3>
              <ul className="lx-bullets compact">{cur.points.map((p) => <li key={p}><span className="lx-tick"><Check size={13} /></span><div><span>{p}</span></div></li>)}</ul>
            </div>
            <Browser shot={cur.shot} tilt />
          </div>
        </div>
      </div>
    </section>
  );
}

export function Industries() {
  return (
    <section className="lx-section lx-ind" id="industries">
      <div className="lx-wrap">
        <SectionHead eyebrow="Who it's for" title={<>Made for businesses that <em>live on the phone</em></>} text="If your sales start with an enquiry and close after a few calls, LeadPilot fits — your statuses and fields make it yours." center />
        <div className="lx-ind-grid" data-stagger>
          {INDUSTRIES.map((x) => (
            <div key={x.title} className="lx-ind-card"><span className="lx-card-ico"><Icon name={x.icon} size={20} /></span><h3>{x.title}</h3><p>{x.text}</p></div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Why() {
  const cell = (v: string) => v === "yes" ? <span className="lx-yes"><Check size={15} /></span> : v === "no" ? <span className="lx-no"><Minus size={15} /></span> : <span className="lx-part">Partly</span>;
  return (
    <section className="lx-section" id="why">
      <div className="lx-wrap">
        <SectionHead eyebrow="Why LeadPilot" title={<>Made for how Indian sales teams <em>actually work</em></>} center />
        <div className="lx-compare" data-reveal>
          <table>
            <thead><tr><th />{COMPARE.cols.map((c, i) => <th key={c} className={i === 2 ? "us" : ""}>{c}</th>)}</tr></thead>
            <tbody>{COMPARE.rows.map(([label, ...v]) => <tr key={label}><td>{label}</td>{v.map((x, i) => <td key={i} className={i === 2 ? "us" : ""}>{cell(x)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function Pricing({ asPage = false }: { asPage?: boolean }) {
  const [annual, setAnnual] = useState(true);
  const [table, setTable] = useState(asPage);
  const price = (m: number) => (annual ? Math.round((m * 10) / 12 / 10) * 10 : m);
  return (
    <section className={`lx-section lx-pricing ${asPage ? "page" : ""}`} id="pricing">
      <div className="lx-wrap">
        <SectionHead as={asPage ? "h1" : "h2"} eyebrow="Pricing" title={<>Simple plans that <em>grow with your team</em></>} text="Every plan includes Meta Lead Ads, custom statuses and fields, follow-ups and the dashboard. Prices in INR, before GST." center />
        <div className="lx-bill" data-reveal>
          <button className={!annual ? "on" : ""} onClick={() => setAnnual(false)} aria-pressed={!annual}>Monthly</button>
          <button className={annual ? "on" : ""} onClick={() => setAnnual(true)} aria-pressed={annual}>Yearly <span>2 months free</span></button>
        </div>
        <div className="lx-plans" data-stagger>
          {PLANS.map((p) => (
            <article key={p.id} className={`lx-plan ${p.featured ? "featured" : ""}`}>
              {p.featured && <span className="lx-plan-tag">Most popular</span>}
              <h3>{p.name}</h3>
              <p className="lx-plan-who">{p.who}</p>
              <div className="lx-plan-price">
                {p.monthly == null ? <b>Custom</b> : <><b>₹{price(p.monthly).toLocaleString("en-IN")}</b><span>/ month</span></>}
              </div>
              <p className="lx-plan-bill">{p.monthly == null ? "Volume pricing, billed yearly" : annual ? `₹${(p.monthly * 10).toLocaleString("en-IN")} billed yearly` : "Billed monthly"}</p>
              <span className="lx-plan-users">{p.users}</span>
              <Link href={p.href} className={`lx-btn ${p.featured ? "" : "ghost"} block`}>{p.cta} <ArrowRight size={15} /></Link>
              <ul>{p.features.map((f) => <li key={f}><Check size={14} /> {f}</li>)}</ul>
            </article>
          ))}
        </div>
        <div className="lx-plan-more">
          <button className="lx-link" onClick={() => setTable(!table)} aria-expanded={table}>{table ? "Hide" : "Compare all"} plan features <ChevronDown size={15} className={table ? "up" : ""} /></button>
        </div>
        {table && (
          <div className="lx-ptable">
            <table>
              <thead><tr><th />{PLANS.map((p) => <th key={p.id} className={p.featured ? "us" : ""}>{p.name}</th>)}</tr></thead>
              {PLAN_TABLE.map((g) => (
                <tbody key={g.group}>
                  <tr className="grp"><td colSpan={5}>{g.group}</td></tr>
                  {g.rows.map(([label, ...v]) => (
                    <tr key={label}><td>{label}</td>{v.map((x, i) => <td key={i} className={i === 1 ? "us" : ""}>{x === true ? <span className="lx-yes"><Check size={14} /></span> : x === false ? <span className="lx-no"><Minus size={14} /></span> : x}</td>)}</tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export function Faq({ items = FAQ, asPage = false, title }: { items?: { q: string; a: string }[]; asPage?: boolean; title?: React.ReactNode }) {
  const [open, setOpen] = useState<number | null>(0);
  const H = asPage ? "h1" : "h2";
  return (
    <section className={`lx-section lx-faq ${asPage ? "page" : ""}`} id="faq">
      <div className="lx-wrap lx-faq-grid">
        <div data-reveal>
          <span className="lx-eyebrow">FAQ</span>
          <H className="lx-h2">{title ?? <>Questions, <em>answered</em></>}</H>
          <p className="lx-lead">Still unsure? Open the live demo and click through every screen yourself.</p>
          <Link href="/login" className="lx-btn ghost"><Play size={14} /> Open live demo</Link>
        </div>
        <div className="lx-faq-list">
          {items.map((f, i) => (
            <div key={f.q} className={`lx-faq-item ${open === i ? "open" : ""}`}>
              <button aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{f.q}<ChevronDown size={18} /></button>
              <div className="lx-faq-a" role="region"><p>{f.a}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const PAGE_NAMES: Record<string, string> = {
  [R.home]: "Home", [R.features]: "Features", [R.how]: "How it works", [R.pricing]: "Pricing", [R.faq]: "FAQ", [R.contact]: "Contact",
};

export function Start({ asPage = false }: { asPage?: boolean }) {
  const [sent, setSent] = useState(false);
  const path = usePathname();
  const H = asPage ? "h1" : "h2";
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const get = (k: string) => String(d.get(k) ?? "").trim();
    const page = PAGE_NAMES[path.replace(/\/$/, "")] ?? "Website";
    // goes to Super Admin → Setup Requests
    addSetupRequest({ name: get("name"), company: get("company"), phone: get("phone"), size: get("size"), source: get("source"), page });
    setSent(true);
  };
  return (
    <section className={`lx-start ${asPage ? "page" : ""}`} id="start">
      <div className="lx-start-bg" aria-hidden="true"><span className="b1" /><span className="b2" /></div>
      <div className="lx-wrap lx-start-grid">
        <div className="lx-start-copy" data-reveal>
          <span className="lx-eyebrow light">Get started</span>
          <H className="lx-h2">Stop losing leads <em>this week.</em></H>
          <p>Open the live demo right now, or tell us about your team and we&apos;ll set up LeadPilot with your statuses, fields and Meta forms.</p>
          <div className="lx-start-actions">
            <Link href="/login" className="lx-btn white lg"><Play size={15} /> Open the live demo</Link>
            <Link href={R.pricing} className="lx-btn ghost-light lg">See pricing</Link>
          </div>
          <ul className="lx-start-points">
            <li><Check size={14} /> Demo logins for admin, team leader and telecaller</li>
            <li><Check size={14} /> Your statuses and fields set up for you</li>
            <li><Check size={14} /> Import your existing Excel data on day one</li>
          </ul>
        </div>
        <form className="lx-form" onSubmit={submit} data-reveal>
          {sent ? (
            <div className="lx-form-done">
              <span className="lx-yes big"><Check size={22} /></span>
              <h3>Thank you! Request received</h3>
              <p>Our team will call you within one working day to set up LeadPilot for you. Questions? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
              <button type="button" className="lx-link" onClick={() => setSent(false)}>Send another request</button>
            </div>
          ) : (
            <>
              <h3>Request a setup</h3>
              <label>Your name<input name="name" required autoComplete="name" placeholder="Rahul Kapoor" /></label>
              <label>Company<input name="company" required autoComplete="organization" placeholder="Acme Realty" /></label>
              <label>Phone<input name="phone" required type="tel" autoComplete="tel" inputMode="tel" pattern="[0-9+ ]{10,15}" placeholder="+91 98xxx xxxxx" /></label>
              <div className="lx-form-row">
                <label>Team size
                  <select name="size" defaultValue="11–50"><option>1–10</option><option>11–50</option><option>51–150</option><option>150+</option></select>
                </label>
                <label>Leads come from
                  <select name="source" defaultValue="Meta ads"><option>Meta ads</option><option>Excel / other</option><option>Both</option></select>
                </label>
              </div>
              <button className="lx-btn block lg" type="submit">Send request <ArrowRight size={16} /></button>
              <p className="lx-form-note">We call you back within one working day. No spam.</p>
            </>
          )}
        </form>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="lx-footer">
      <div className="lx-wrap">
        <div className="lx-footer-top">
          <div className="lx-footer-brand">
            <Link href={R.home} className="lx-logo light"><span className="lx-logo-mark" />{BRAND.name}</Link>
            <p>{BRAND.tagline}. Capture leads from Meta ads, work them with your own statuses, record and transcribe every call, and never miss a follow-up.</p>
            <Link href={R.contact} className="lx-btn sm">Get started <ArrowRight size={14} /></Link>
          </div>
          {FOOTER.map((c) => (
            <div key={c.title} className="lx-footer-col">
              <b>{c.title}</b>
              {c.links.map(([l, h]) => <Link key={l} href={h}>{l}</Link>)}
            </div>
          ))}
        </div>
        <div className="lx-footer-word" aria-hidden="true">{BRAND.name}</div>
        <div className="lx-footer-bottom">
          <span>© {new Date().getFullYear()} {BRAND.name}. Made in India.</span>
          <span>Product screens shown are the real app with sample data.</span>
        </div>
      </div>
    </footer>
  );
}

/* ---------------------------------------------------------------- page building blocks */

/** top of every inner page */
export function PageHero({ eyebrow, title, text, children }: { eyebrow: string; title: React.ReactNode; text: string; children?: React.ReactNode }) {
  return (
    <section className="lx-phero">
      <div className="lx-hero-bg" aria-hidden="true"><span className="b1" /><span className="b2" /><span className="grid" /></div>
      <div className="lx-wrap lx-phero-in">
        <span className="lx-eyebrow in">{eyebrow}</span>
        <h1 className="in" style={{ ["--d" as string]: ".06s" }}>{title}</h1>
        <p className="in" style={{ ["--d" as string]: ".12s" }}>{text}</p>
        {children && <div className="lx-phero-extra in" style={{ ["--d" as string]: ".18s" }}>{children}</div>}
      </div>
    </section>
  );
}

/** sticky row of chips that jump to each module on the Features page */
export function FeatureJump() {
  const [cur, setCur] = useState("");
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setCur(e.target.id)), { rootMargin: "-40% 0px -55% 0px" });
    SHOWCASES.forEach((s) => { const n = document.getElementById(s.id); if (n) io.observe(n); });
    return () => io.disconnect();
  }, []);
  return (
    <nav className="lx-jump" aria-label="Modules">
      <div className="lx-wrap lx-jump-in">
        {SHOWCASES.map((s) => <a key={s.id} href={`#${s.id}`} className={cur === s.id ? "on" : ""}>{s.eyebrow}</a>)}
      </div>
    </nav>
  );
}

/** short call-to-action at the end of each page */
export function CtaBand({ title = <>Ready to stop <em>losing leads?</em></>, text = "Open the live demo now, or tell us about your team and we’ll set LeadPilot up for you." }: { title?: React.ReactNode; text?: string }) {
  return (
    <section className="lx-cta">
      <div className="lx-wrap">
        <div className="lx-cta-box" data-reveal>
          <div className="lx-cta-glow" aria-hidden="true" />
          <div className="lx-cta-copy"><h2>{title}</h2><p>{text}</p></div>
          <div className="lx-cta-actions">
            <Link href={R.contact} className="lx-btn white lg">Get started <ArrowRight size={16} /></Link>
            <Link href={R.demo} className="lx-btn ghost-light lg"><Play size={15} /> Live demo</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** small "next page" links so visitors keep exploring */
export function NextPages({ items }: { items: { href: string; label: string; text: string }[] }) {
  return (
    <section className="lx-next">
      <div className="lx-wrap lx-next-grid" data-stagger>
        {items.map((x) => (
          <Link key={x.href} href={x.href} className="lx-next-card"><span>{x.label}</span><p>{x.text}</p><ArrowUpRight size={18} /></Link>
        ))}
      </div>
    </section>
  );
}
