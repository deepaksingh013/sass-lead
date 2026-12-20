"use client";

import { useEffect, useRef, useState } from "react";
import { Badge, Card, Note, Steps } from "@/components/ui";
import { Chips, Modal, ToggleRow, useToast } from "@/components/interactive";
import { ArrowLeftRightIcon, CheckIcon, FlagIcon, InfinityIcon, RefreshCwIcon } from "lucide-react";
import { Select } from "@/components/select";
import { FieldMapper } from "@/components/field-mapper";

const FB_BLUE = "#0866ff";
const IG = "linear-gradient(45deg,#f58529,#dd2a7b,#8134af)";

function MetaMark({ size = 16 }: { size?: number }) {
  return <b style={{ fontSize: size, color: FB_BLUE, letterSpacing: "-0.02em" }}><InfinityIcon size={14} /> Meta</b>;
}
function PlatformIcon({ p }: { p: "fb" | "ig" }) {
  return <span className="avatar sm" style={{ background: p === "fb" ? FB_BLUE : IG, color: "#fff", width: 20, height: 20, fontSize: 10 }}>{p === "fb" ? "f" : "◎"}</span>;
}

const PAGES = [
  { id: "acme", name: "Acme Realty", sub: "Facebook Page · 48K followers", ig: "@acmerealty.in" },
  { id: "skyline", name: "Skyline Heights by Acme", sub: "Facebook Page · 12K followers", ig: "@skylineheights" },
];
const PERMS: [string, string][] = [
  ["pages_show_list", "Show a list of the Pages you manage"],
  ["leads_retrieval", "Access leads for your Pages"],
  ["pages_manage_ads", "Manage ads for your Pages"],
  ["pages_read_engagement", "Read content posted on the Page"],
  ["ads_read", "Read ad campaign & ad names"],
  ["business_management", "Manage your business"],
  ["instagram_basic", "Access your Instagram account profile"],
];

const FORMS: Record<string, { id: string; name: string; leads: number; last: string; status: "Active" | "Archived"; on: ("fb" | "ig")[] }[]> = {
  acme: [
    { id: "f1", name: "2BHK Andheri – Dec Offer", leads: 1842, last: "4 min ago", status: "Active", on: ["fb", "ig"] },
    { id: "f2", name: "Site Visit Booking Form", leads: 612, last: "22 min ago", status: "Active", on: ["fb"] },
    { id: "f3", name: "Diwali Campaign 2026", leads: 2310, last: "28 Oct", status: "Archived", on: ["fb", "ig"] },
  ],
  skyline: [
    { id: "f4", name: "Skyline Heights – Price Sheet", leads: 1406, last: "9 min ago", status: "Active", on: ["ig"] },
    { id: "f5", name: "Skyline – NRI Enquiry", leads: 188, last: "Yesterday", status: "Active", on: ["fb"] },
  ],
};

const META_COLUMNS = [
  { col: "full_name", sample: "Ravi Kulkarni" }, { col: "phone_number", sample: "+91 98xxxx4410" }, { col: "email", sample: "ravi.k@gmail.com" },
  { col: "zip_code", sample: "400069" }, { col: "state", sample: "Maharashtra" }, { col: "preferred_location?", sample: "Andheri East" },
  { col: "when_do_you_plan_to_buy?", sample: "Within 3 months" }, { col: "ad_name", sample: "Dec_2BHK_Carousel_v2" }, { col: "form_id", sample: "1029384756" },
];

const LIVE_NAMES = ["Rohan Mehra", "Sakshi Kulkarni", "Imran Shaikh", "Divya Nair", "Aakash Patil", "Neelam Gupta", "Harsh Vora"];
const AGENTS = ["Priya", "Karan", "Fatima", "Sneha", "Arjun"];

type Live = { name: string; form: string; agent: string; time: string; on: "fb" | "ig" };

export function FacebookSync() {
  const toast = useToast();
  const [step, setStep] = useState(0); // 0 connect, 1 page & forms, 2 mapping, 3 sync options, 4 syncing, 5 live
  const [login, setLogin] = useState(false);
  const [mstep, setMstep] = useState(0); // 0 continue as, 1 business, 2 pages, 3 permissions, 4 connecting, 5 done
  const [mPages, setMPages] = useState<string[]>(["acme", "skyline"]);
  const [connected, setConnected] = useState<string[]>([]);
  const [page, setPage] = useState("acme");
  const [forms, setForms] = useState<string[]>(["f1", "f2"]);
  const [range, setRange] = useState<string | string[]>("Last 30 days");
  const [progress, setProgress] = useState(0);
  const [live, setLive] = useState<Live[]>([]);
  const [paused, setPaused] = useState(false);
  const tick = useRef(0);

  const pageForms = FORMS[page];
  const chosen = pageForms.filter((f) => forms.includes(f.id));
  const past = range === "Don't import old leads" ? 0 : Math.round(chosen.reduce((a, f) => a + f.leads, 0) * (range === "Last 7 days" ? 0.12 : range === "Last 30 days" ? 0.45 : 1));
  const dupes = Math.round(past * 0.08);

  // simulated sync progress
  useEffect(() => {
    if (step !== 4) return;
    const id = setInterval(() => setProgress((p) => Math.min(100, p + 12)), 350);
    return () => clearInterval(id);
  }, [step]);
  useEffect(() => {
    if (step === 4 && progress >= 100) {
      setStep(5);
      toast({ title: `Meta Lead Ads sync live · ${(past - dupes).toLocaleString("en-IN")} leads imported`, sub: `${dupes} duplicates merged · new leads arrive instantly`, actions: [{ label: "Undo import", light: true }] });
    }
  }, [step, progress, past, dupes, toast]);

  // simulated real-time leads via webhook
  useEffect(() => {
    if (step !== 5 || paused) return;
    const id = setInterval(() => {
      const i = tick.current++;
      const now = new Date();
      setLive((l) => [{ name: LIVE_NAMES[i % LIVE_NAMES.length], form: chosen[i % chosen.length]?.name ?? "Form", agent: AGENTS[i % AGENTS.length], on: (i % 3 === 1 ? "ig" : "fb") as Live["on"], time: now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) }, ...l].slice(0, 6));
    }, 4000);
    return () => clearInterval(id);
  }, [step, paused, chosen]);

  const toggleForm = (id: string) => setForms(forms.includes(id) ? forms.filter((x) => x !== id) : [...forms, id]);

  return (
    <>
      <Steps items={["Connect Meta", "Page & lead forms", "Map fields", "Sync & assign"]} done={Math.min(step, 4)} current={Math.min(step, 3)} />

      {step === 0 && (
        <div className="grid g2">
          <Card title={<span className="row" style={{ gap: 8 }}><MetaMark /> Lead Ads <span className="muted small" style={{ fontWeight: 400 }}>· Facebook &amp; Instagram</span></span>}>
            <div className="col" style={{ gap: 12, alignItems: "flex-start" }}>
              <div className="small muted">Leads from your Facebook &amp; Instagram lead forms come into the CRM <b>within seconds</b>, get assigned to an agent automatically and show up on their My Day. No more downloading CSVs.</div>
              <button className="btn" style={{ background: FB_BLUE, color: "#fff", borderColor: FB_BLUE, padding: "10px 18px" }} onClick={() => { setMstep(0); setLogin(true); }}><InfinityIcon size={14} />  Connect with Meta</button>
              <div className="xs muted">You need admin access to the Page in Meta Business Suite (Business portfolio → Pages → Full control).</div>
            </div>
          </Card>
          <Card title="What gets synced">
            <div className="kv"><span>New leads</span><span>Instantly (webhook)</span></div>
            <div className="kv"><span>Old leads</span><span>Up to last 90 days</span></div>
            <div className="kv"><span>Form answers</span><span>Mapped to CRM fields</span></div>
            <div className="kv"><span>Campaign / ad name</span><span>Saved on lead</span></div>
            <div className="kv"><span>Instagram lead ads</span><span>Included</span></div>
            <div className="kv"><span>Duplicates</span><span>Matched on mobile</span></div>
          </Card>
        </div>
      )}

      {step === 1 && (
        <div className="grid side-main">
          <Card title="Page" right={<Badge tone="green"><CheckIcon size={14} /> Meta · Acme Realty Group</Badge>}>
            {PAGES.filter((p) => connected.includes(p.id)).map((p) => (
              <label key={p.id} className="list-row" style={{ cursor: "pointer", background: page === p.id ? "#eef2ff" : undefined, borderRadius: 8, padding: "10px 8px" }}>
                <input type="radio" name="fbpage" checked={page === p.id} onChange={() => { setPage(p.id); setForms(FORMS[p.id].filter((f) => f.status === "Active").map((f) => f.id)); }} />
                <span className="avatar sm" style={{ background: FB_BLUE, color: "#fff" }}>f</span>
                <div><b className="small">{p.name}</b><div className="xs muted">{p.sub}</div><div className="xs muted row" style={{ gap: 4 }}><PlatformIcon p="ig" /> {p.ig}</div></div>
              </label>
            ))}
          </Card>
          <Card title="Lead forms to sync" sub="Pick one or more forms from this Page">
            <table className="tbl">
              <thead><tr><th /><th>Instant form</th><th>Runs on</th><th>Total leads</th><th>Last lead</th><th>Status</th></tr></thead>
              <tbody>{pageForms.map((f) => (
                <tr key={f.id} className={forms.includes(f.id) ? "sel" : ""} style={{ cursor: "pointer" }} onClick={() => toggleForm(f.id)}>
                  <td><input type="checkbox" className="cb" checked={forms.includes(f.id)} readOnly /></td>
                  <td><b>{f.name}</b></td><td><div className="row nowrap" style={{ gap: 4 }}>{f.on.map((o) => <PlatformIcon key={o} p={o} />)}</div></td><td>{f.leads.toLocaleString("en-IN")}</td><td>{f.last}</td>
                  <td><Badge tone={f.status === "Active" ? "green" : "gray"}>{f.status}</Badge></td>
                </tr>
              ))}</tbody>
            </table>
            <div className="row mt12"><button className="btn" onClick={() => setStep(0)}>Back</button><button className="btn primary ml-auto" disabled={!forms.length} onClick={() => setStep(2)}>Continue · {forms.length} form{forms.length === 1 ? "" : "s"} →</button></div>
          </Card>
        </div>
      )}

      {step === 2 && (
        <div className="grid main-side">
          <Card title="Map instant form questions to CRM fields" sub="Matched automatically. Change any field if needed">
            <FieldMapper rows={META_COLUMNS} sourceLabel="Meta form question" />
            <div className="row mt12"><button className="btn" onClick={() => setStep(1)}>Back</button><button className="btn primary ml-auto" onClick={() => setStep(3)}>Continue →</button></div>
          </Card>
          <div className="col">
            <Card title="Lead details">
              <div className="col" style={{ gap: 10 }}>
                <div className="field"><label>Lead source</label><div className="input">Meta Ads (Facebook / Instagram, detected per lead)</div></div>
                <div className="field"><label>Add to campaign</label><Select options={["Skyline Heights \u2013 Facebook", "Create new from form name"]} /></div>
                <div className="field"><label>Default status</label><Select options={["New", "Pending"]} /></div>
              </div>
            </Card>
            <Note tone="blue">Phone numbers are cleaned automatically (+91, spaces, leading 0) before matching duplicates.</Note>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="grid g2">
          <Card title="Old leads already in Meta">
            <Chips options={["Last 7 days", "Last 30 days", "Last 90 days", "Don't import old leads"]} value={range} onChange={setRange} />
            <div className="grid g3 mt12" style={{ gap: 8 }}>
              <div className="card stat"><div className="label">Will import</div><div className="value" style={{ fontSize: 22 }}>{(past - dupes).toLocaleString("en-IN")}</div></div>
              <div className="card stat"><div className="label">Already in CRM</div><div className="value" style={{ fontSize: 22 }}>{dupes}</div><div className="xs muted">updated, not duplicated</div></div>
              <div className="card stat"><div className="label">Forms</div><div className="value" style={{ fontSize: 22 }}>{chosen.length}</div></div>
            </div>
            <div className="xs muted mt8">Meta keeps leads downloadable for 90 days only. Older leads must be uploaded as a file.</div>
          </Card>
          <Card title="New leads (auto-sync)">
            <ToggleRow on sub="Arrives in the CRM within a few seconds of the form being submitted">Sync new leads in real time</ToggleRow>
            <ToggleRow on sub="Uses your rule: Facebook → Team Amit V. · round robin">Auto-assign to agents</ToggleRow>
            <ToggleRow on sub="Brochure template">Send WhatsApp welcome message</ToggleRow>
            <ToggleRow on sub="Agent gets a push notification on the app">Notify assigned agent</ToggleRow>
            <ToggleRow on>Include Instagram lead ads</ToggleRow>
          </Card>
          <div className="row" style={{ gridColumn: "1 / -1" }}>
            <button className="btn" onClick={() => setStep(2)}>Back</button>
            <button className="btn primary ml-auto" onClick={() => { setProgress(0); setStep(4); }}>Start sync</button>
          </div>
        </div>
      )}

      {step === 4 && (
        <Card title="Syncing from Meta…" sub={`${chosen.map((f) => f.name).join(" · ")}`}>
          <div className="bar"><span style={{ width: `${progress}%`, background: FB_BLUE }} /></div>
          <div className="row between mt8 small"><span>{Math.round((progress / 100) * past).toLocaleString("en-IN")} / {past.toLocaleString("en-IN")} leads</span><span className="muted">Cleaning numbers · checking duplicates · assigning</span></div>
        </Card>
      )}

      {step === 5 && (
        <>
          <div className="grid g5">
            <div className="card stat"><div className="label">Status</div><div className="value" style={{ fontSize: 20, color: paused ? "var(--amber)" : "var(--green)" }}>{paused ? "❚❚ Paused" : "● Live"}</div></div>
            <div className="card stat"><div className="label">Imported (old)</div><div className="value">{(past - dupes).toLocaleString("en-IN")}</div></div>
            <div className="card stat"><div className="label">New since connect</div><div className="value">{tick.current}</div></div>
            <div className="card stat"><div className="label">Avg sync time</div><div className="value">3 sec</div></div>
            <div className="card stat"><div className="label">Last synced</div><div className="value" style={{ fontSize: 18 }}>{live[0]?.time ?? "Just now"}</div></div>
          </div>
          <div className="grid main-side">
            <Card title="Incoming leads · live" right={<span className="xs muted">A new test lead arrives every few seconds</span>}>
              {live.length === 0 ? <div className="muted small">Waiting for the next form submission…</div> : (
                <table className="tbl">
                  <thead><tr><th>Lead</th><th>Form</th><th>Assigned to</th><th>Received</th><th /></tr></thead>
                  <tbody>{live.map((l, i) => (
                    <tr key={l.time + l.name} style={i === 0 ? { background: "#f0fdf4" } : undefined}>
                      <td><div className="row nowrap" style={{ gap: 6 }}><PlatformIcon p={l.on} /><b>{l.name}</b></div></td><td className="small">{l.form}</td><td>{l.agent}</td><td className="small">{l.time}</td>
                      <td><Badge tone="green">WhatsApp sent</Badge></td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
            </Card>
            <Card title="Connection">
              <div className="kv"><span>Page</span><span>{PAGES.find((p) => p.id === page)?.name}</span></div>
              <div className="kv"><span>Forms</span><span>{chosen.length}</span></div>
              <div className="kv"><span>Business portfolio</span><span>Acme Realty Group</span></div>
              <div className="kv"><span>Instagram</span><span>{PAGES.find((p) => p.id === page)?.ig}</span></div>
              <div className="kv"><span>Connected by</span><span>Rahul Kapoor</span></div>
              <div className="kv"><span>Webhook</span><span>leadgen · subscribed ✓</span></div>
              <div className="kv"><span>Access token</span><span>Valid · renews automatically</span></div>
              <div className="col mt12" style={{ gap: 8 }}>
                <button className="btn" onClick={() => toast({ title: "Sync complete", sub: "No missed leads found in the last 24 hours" })}><RefreshCwIcon size={14} /> Sync now (check missed leads)</button>
                <button className="btn" onClick={() => toast({ title: "Test lead sent from Meta", sub: "“<test lead: dummy data for full_name>” will appear in a few seconds" })}><FlagIcon size={14} /> Send test lead</button>
                <button className="btn" onClick={() => setStep(1)}>Change forms</button>
                <button className="btn" onClick={() => toast({ title: "Opening Meta Business Suite", sub: "Business settings → Integrations → Leads access" })}>↗ Manage in Meta Business Suite</button>
                <button className="btn" onClick={() => { setPaused(!paused); toast({ title: paused ? "Meta sync resumed" : "Meta sync paused", sub: paused ? undefined : "Leads stay in Meta; we'll pull them when you resume" }); }}>{paused ? "▶ Resume sync" : "❚❚ Pause sync"}</button>
                <button className="btn" style={{ color: "var(--red)" }} onClick={() => { setStep(0); setLive([]); tick.current = 0; setConnected([]); toast({ title: "Meta disconnected", sub: "Leads already imported stay in the CRM" }); }}>Disconnect</button>
              </div>
            </Card>
          </div>
        </>
      )}

      <Modal open={login} onClose={() => setLogin(false)} title={<span className="row" style={{ gap: 8 }}><MetaMark size={15} /><span className="muted small" style={{ fontWeight: 400 }}>Facebook Login for Business</span></span>} size="sm"
        footer={mstep === 4 ? undefined : mstep === 5 ? (
          <button className="btn" style={{ background: FB_BLUE, color: "#fff", borderColor: FB_BLUE, width: "100%", justifyContent: "center" }} onClick={() => { setLogin(false); setConnected(mPages); setPage(mPages[0]); setForms(FORMS[mPages[0]].filter((f) => f.status === "Active").map((f) => f.id)); setStep(1); toast({ title: "Meta connected", sub: `Acme Realty Group · ${mPages.length} Page${mPages.length > 1 ? "s" : ""} + Instagram` }); }}>Done</button>
        ) : (
          <>
            {mstep > 0 && <button className="btn" onClick={() => setMstep(mstep - 1)}>Back</button>}
            <button className="btn ml-auto" style={{ background: FB_BLUE, color: "#fff", borderColor: FB_BLUE }} disabled={mstep === 2 && !mPages.length}
              onClick={() => { if (mstep === 3) { setMstep(4); setTimeout(() => setMstep(5), 1400); } else setMstep(mstep + 1); }}>
              {mstep === 0 ? "Continue as Rahul" : mstep === 3 ? "Save" : "Continue"}
            </button>
          </>
        )}>
        {mstep < 4 && <div className="row" style={{ gap: 4, marginBottom: 12 }}>{[0, 1, 2, 3].map((k) => <span key={k} style={{ flex: 1, height: 3, borderRadius: 3, background: k <= mstep ? FB_BLUE : "var(--line)" }} />)}</div>}

        {mstep === 0 && (
          <div className="col" style={{ gap: 12, alignItems: "center", textAlign: "center" }}>
            <div className="row" style={{ gap: 10 }}><span className="avatar lg" style={{ background: "var(--primary)", color: "#fff" }}>LP</span><span className="muted"><ArrowLeftRightIcon size={14} /></span><span className="avatar lg" style={{ background: FB_BLUE, color: "#fff" }}><InfinityIcon size={14} /></span></div>
            <div><b>LeadPilot CRM</b> is requesting access to your Meta business assets</div>
            <div className="list-row" style={{ border: "1px solid var(--line)", borderRadius: 10, padding: 10, alignSelf: "stretch" }}><span className="avatar">RK</span><div style={{ textAlign: "left" }}><b className="small">Rahul Kapoor</b><div className="xs muted">Logged in to Facebook</div></div><span className="link xs ml-auto">Not you?</span></div>
            <div className="xs muted">LeadPilot will receive your name and profile picture. You choose the business, Pages and Instagram accounts next.</div>
          </div>
        )}

        {mstep === 1 && (
          <div className="col" style={{ gap: 10 }}>
            <b>Select a business portfolio</b>
            <div className="xs muted">LeadPilot will use the assets in this business portfolio.</div>
            {[["Acme Realty Group", "Admin · 2 Pages · 3 ad accounts", true], ["Rahul Kapoor (personal)", "No business portfolio", false]].map(([n, sub, on]) => (
              <label key={String(n)} className="list-row" style={{ border: `1px solid ${on ? FB_BLUE : "var(--line)"}`, borderRadius: 10, padding: 10, cursor: "pointer" }}>
                <input type="radio" name="biz" defaultChecked={Boolean(on)} /><span className="avatar sm">{String(n)[0]}</span><div><b className="small">{n}</b><div className="xs muted">{sub}</div></div>
              </label>
            ))}
          </div>
        )}

        {mstep === 2 && (
          <div className="col" style={{ gap: 10 }}>
            <b>Choose the Pages and Instagram accounts</b>
            <div className="xs muted">Leads from instant forms on these will come into LeadPilot.</div>
            <label className="row xs" style={{ cursor: "pointer" }}><input type="checkbox" className="cb" checked={mPages.length === PAGES.length} onChange={(e) => setMPages(e.target.checked ? PAGES.map((p) => p.id) : [])} /> Opt in to all current and future Pages</label>
            {PAGES.map((p) => (
              <label key={p.id} className="list-row" style={{ border: "1px solid var(--line)", borderRadius: 10, padding: 10, cursor: "pointer" }}>
                <input type="checkbox" className="cb" checked={mPages.includes(p.id)} onChange={() => setMPages(mPages.includes(p.id) ? mPages.filter((x) => x !== p.id) : [...mPages, p.id])} />
                <div style={{ flex: 1 }}>
                  <div className="row" style={{ gap: 6 }}><PlatformIcon p="fb" /><b className="small">{p.name}</b></div>
                  <div className="row xs muted" style={{ gap: 6, marginTop: 4 }}><PlatformIcon p="ig" />{p.ig}</div>
                </div>
              </label>
            ))}
          </div>
        )}

        {mstep === 3 && (
          <div className="col" style={{ gap: 4 }}>
            <b>Review what LeadPilot CRM can do</b>
            <div className="xs muted" style={{ marginBottom: 6 }}>Turning off required permissions will stop leads from syncing.</div>
            {PERMS.map(([k, d]) => (
              <div key={k} className="kv"><span style={{ color: "var(--ink)" }}>{d}<div className="xs muted mono">{k}</div></span><span className="badge t-green">Required</span></div>
            ))}
          </div>
        )}

        {mstep === 4 && (
          <div className="col" style={{ alignItems: "center", gap: 12, padding: "30px 0" }}>
            <div className="spinner" style={{ width: 34, height: 34, border: `3px solid #dbeafe`, borderTopColor: FB_BLUE, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
            <div className="small">Connecting LeadPilot CRM to Meta…</div>
          </div>
        )}

        {mstep === 5 && (
          <div className="col" style={{ alignItems: "center", gap: 10, textAlign: "center", padding: "10px 0" }}>
            <span className="avatar lg" style={{ background: "#dcfce7", color: "#16a34a", fontSize: 22 }}><CheckIcon size={14} /></span>
            <b>LeadPilot CRM has been connected to Meta</b>
            <div className="small muted">Acme Realty Group · {mPages.length} Page{mPages.length > 1 ? "s" : ""} · {mPages.length} Instagram account{mPages.length > 1 ? "s" : ""}. You can change this any time in Meta Business Suite → Business integrations.</div>
          </div>
        )}
        <div className="xs muted" style={{ marginTop: 12, textAlign: "center" }}>Demo only. No real Meta login, and no password is ever asked for.</div>
      </Modal>
    </>
  );
}
