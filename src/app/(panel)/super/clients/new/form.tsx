"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, Building2Icon, CheckIcon, ChevronDownIcon, CopyIcon, CrownIcon, EyeIcon, EyeOffIcon, GaugeIcon, InfinityIcon, KeyRoundIcon, MailIcon, RefreshCwIcon, ShieldCheckIcon, UserRoundIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Select } from "@/components/select";
import { AccessEditor, Switch, extrasOf } from "@/components/access-editor";
import { WhatsAppIcon } from "@/components/icons";
import { Modal, useToast } from "@/components/interactive";
import {
  ACCESS, ACCESS_ITEMS, PLANS, PLAN_LIMITS, addClient, newClientId, planAccess, updateClient, useClients,
  type Client, type Limits, type Plan,
} from "@/lib/clients";

const INDUSTRIES = ["Real estate", "Education", "Insurance", "Loans", "Healthcare", "Automobile", "Solar", "Interiors", "Other"];
const PLAN_NOTE: Record<Plan, string> = {
  Starter: "Small team · basic lead work",
  Growth: "Most clients · calls, email, WhatsApp",
  Enterprise: "Everything · big teams",
  Custom: "Pick access yourself",
};
const LIMITS: { key: keyof Limits; label: string; unit: string }[] = [
  { key: "seats", label: "User seats", unit: "users" },
  { key: "branches", label: "Branches", unit: "offices" },
  { key: "keepDays", label: "Keep recordings", unit: "days" },
];

/** two months is the longest free trial */
const TRIALS = [{ value: "0", label: "No trial — active now" }, { value: "7", label: "7 days" }, { value: "14", label: "14 days" }, { value: "30", label: "1 month" }, { value: "60", label: "2 months (maximum)" }];
const trialStatus = (days: string) => (Number(days) ? `Trial · ${days}d` : "Active");
/** days left now; a switched-off panel remembers its trial in statusBefore */
const trialLeft = (c: Client) => (c.status === "Suspended" ? c.statusBefore ?? "" : c.status).match(/Trial · (\d+)d/)?.[1] ?? "0";

/** 12 characters, without look-alikes such as 0/O and 1/l */
const makePassword = () => {
  const set = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => set[n % set.length]).join("");
};

export function ClientForm({ editId }: { editId?: string }) {
  const router = useRouter();
  const toast = useToast();
  const clients = useClients();
  const editing = editId ? clients.find((c) => c.id === editId) : undefined;

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("Real estate");
  const [gstin, setGstin] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("India – Mumbai") /* the only one for now, so it is not asked */;
  const [admin, setAdmin] = useState({ name: "", email: "", mobile: "" });
  const [plan, setPlan] = useState<Plan>("Growth");
  const [limits, setLimits] = useState<Limits>(PLAN_LIMITS.Growth);
  const [access, setAccess] = useState<string[]>(planAccess("Growth"));
  const [trial, setTrial] = useState("14");
  const [pass, setPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  /** saved: the login to hand over. Shown once, the password is not kept in the browser */
  const [login, setLogin] = useState<{ email: string; password: string } | null>(null);
  const [tried, setTried] = useState(false);
  const [showAccess, setShowAccess] = useState(false);

  // fill the form once the saved client is loaded
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    if (!editing || filled) return;
    setName(editing.name); setIndustry(editing.industry); setGstin(editing.gstin); setCity(editing.city); setRegion(editing.region);
    setAdmin(editing.admin); setPlan(editing.plan); setLimits(editing.limits); setAccess(editing.access); setTrial(trialLeft(editing));
    setFilled(true);
  }, [editing, filled]);

  const pickPlan = (p: Plan) => {
    setPlan(p);
    if (p !== "Custom") { setLimits(PLAN_LIMITS[p]); setAccess(planAccess(p)); } else setShowAccess(true);
  };
  const has = (id: string) => access.includes(id) || !!ACCESS_ITEMS.find((a) => a.id === id)?.locked;

  const onCount = ACCESS_ITEMS.filter((a) => has(a.id)).length;
  const extras = extrasOf(access, plan);
  const emailOk = /^\S+@\S+\.\S+$/.test(admin.email.trim());
  const passOk = pass ? pass.trim().length >= 8 : !!editing;
  const missing = [!name.trim() && "company name", !admin.name.trim() && "admin name", !emailOk && "admin email", !passOk && "password"].filter(Boolean) as string[];

  const save = () => {
    setTried(true);
    if (missing.length) { document.querySelector(".ac-bad")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const data = {
      name: name.trim(), industry, gstin: gstin.trim().toUpperCase(), city: city.trim(), region, admin: { name: admin.name.trim(), email: admin.email.trim(), mobile: admin.mobile.trim() },
      plan, limits, access: ACCESS_ITEMS.filter((a) => has(a.id)).map((a) => a.id), trialDays: Number(trial),
    };
    if (editing) {
      // only a changed trial touches the status, and a switched-off panel stays off
      const left = trialLeft(editing);
      const st = trial === left ? {} : editing.status === "Suspended" ? { statusBefore: trialStatus(trial) } : { status: trialStatus(trial) };
      updateClient(editing.id, { ...data, ...st, trialDays: trial === left ? editing.trialDays : Number(trial), users: `${editing.users.split("/")[0].trim()} / ${limits.seats}` });
      toast({ title: `${data.name} updated`, sub: "The client sees the change on next refresh" });
    } else {
      const c: Client = { ...data, id: newClientId(data.name), users: `0 / ${limits.seats}`, leads: "0", calls: "—", health: 60, active: "—", status: trialStatus(trial) };
      addClient(c);
      toast({ title: `${data.name} created`, sub: "Copy the login and send it to the client" });
    }
    if (pass) setLogin({ email: data.admin.email, password: pass.trim() }); else router.push("/super/clients");
  };

  const done = () => router.push("/super/clients");
  const copy = async () => {
    if (!login) return;
    try { await navigator.clipboard.writeText(`LeadPilot login\nEmail: ${login.email}\nPassword: ${login.password}`); toast({ title: "Email and password copied" }); }
    catch { toast({ title: "Could not copy", sub: "Select the text and copy it by hand" }); }
  };
  const left = editing ? trialLeft(editing) : "0";
  const trialOptions = TRIALS.some((t) => t.value === left) ? TRIALS : [{ value: left, label: `${left} days left` }, ...TRIALS];
  const bad = (v: boolean) => (tried && v ? "ac-bad" : "");
  const title = editing ? `Edit ${editing.name}` : "Add client";

  return (
    <Page title={title} crumb="LeadPilot / Super Admin / Clients" actions={
      <Link href="/super/clients" className="btn sm"><ArrowLeftIcon size={14} /> Back</Link>
    }>
      <div className="ac-wrap">
        <div className="ac-main">
          {/* 1 — company */}
          <section className="card ac-card">
            <div className="ac-head"><span className="ac-n"><Building2Icon size={15} /></span><div><b>Company</b><div className="xs muted">Who the client is</div></div></div>
            <div className="ac-grid ac-g4">
              <div className={`field ${bad(!name.trim())}`}><label>Company name *</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunrise Homes Pvt Ltd" autoFocus={!editId} /></div>
              <div className="field"><label>Industry</label><Select value={industry} onChange={setIndustry} options={INDUSTRIES} /></div>
              <div className="field"><label>City</label><input className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Pune" /></div>
              <div className="field"><label>GSTIN <span className="faint">(optional)</span></label><input className="input" value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="27ABCDE1234F1Z5" maxLength={15} /></div>
            </div>
          </section>

          {/* 2 — admin login */}
          <section className="card ac-card">
            <div className="ac-head"><span className="ac-n"><UserRoundIcon size={15} /></span><div><b>Admin login</b><div className="xs muted">You give this login to the client. They add their own team after this</div></div></div>
            <div className="ac-grid ac-g4b">
              <div className={`field ${bad(!admin.name.trim())}`}><label>Admin name *</label><input className="input" value={admin.name} onChange={(e) => setAdmin({ ...admin, name: e.target.value })} placeholder="Full name" /></div>
              <div className={`field ${bad(!emailOk)}`}><label>Email *</label><input className="input" type="email" value={admin.email} onChange={(e) => setAdmin({ ...admin, email: e.target.value })} placeholder="admin@company.in" />{tried && !!admin.email.trim() && !emailOk && <div className="xs" style={{ color: "var(--red)" }}>Check the email</div>}</div>
              <div className="field"><label>Mobile</label><input className="input" inputMode="tel" value={admin.mobile} onChange={(e) => setAdmin({ ...admin, mobile: e.target.value.replace(/[^\d+ ]/g, "") })} placeholder="+91 98xxx xxxxx" /></div>
              <div className={`field ${bad(!passOk)}`}><label htmlFor="cl-pass">{editing ? "New password" : "Password *"}</label>
                <div className="ac-pass">
                  <input id="cl-pass" className="input" type={showPass ? "text" : "password"} autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder={editing ? "Leave empty to keep" : "At least 8 characters"} />
                  <button type="button" aria-label={showPass ? "Hide password" : "Show password"} title={showPass ? "Hide" : "Show"} onClick={() => setShowPass(!showPass)}>{showPass ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}</button>
                  <button type="button" aria-label="Make a password" title="Make a strong password" onClick={() => { setPass(makePassword()); setShowPass(true); }}><RefreshCwIcon size={14} /></button>
                </div>
                {tried && !passOk && <div className="xs" style={{ color: "var(--red)" }}>At least 8 characters</div>}</div>
            </div>
            <div className="xs muted" style={{ marginTop: 8 }}>{editing ? "Type a new password only if the client forgot theirs." : "You give the client this email and password. After saving you can copy both."}</div>
          </section>

          {/* 3 — plan & limits */}
          <section className="card ac-card">
            <div className="ac-head"><span className="ac-n"><GaugeIcon size={15} /></span><div><b>Plan & limits</b><div className="xs muted">Picking a plan fills the limits and access below — change anything after</div></div></div>
            <div className="ac-plans">
              {PLANS.map((p) => (
                <button key={p} type="button" className={`ac-plan ${plan === p ? "on" : ""}`} onClick={() => pickPlan(p)}>
                  <b>{p === "Enterprise" && <CrownIcon size={13} />} {p}</b>
                  <span>{PLAN_NOTE[p]}</span>
                </button>
              ))}
            </div>
            <div className="ac-grid ac-g4b" style={{ marginTop: 12 }}>
              {LIMITS.map((l) => (
                <div key={l.key} className="field"><label>{l.label}</label>
                  <div className="ac-unit"><input className="input" type="number" min={0} value={limits[l.key]} onChange={(e) => setLimits({ ...limits, [l.key]: Math.max(0, Number(e.target.value)) })} /><span>{l.unit}</span></div>
                </div>
              ))}
              <div className="field"><label>Free trial</label><Select value={trial} onChange={setTrial} options={trialOptions} /></div>
            </div>
          </section>

          {/* 4 — the client's own APIs */}
          <section className="card ac-card">
            <div className="ac-head"><span className="ac-n"><KeyRoundIcon size={15} /></span><div><b>Client&apos;s own APIs</b><div className="xs muted">The client adds these after login and pays the provider directly. You do not give any key.</div></div></div>
            <div className="ac-apis">
              {([["meta", "Meta app", "Meta App", <InfinityIcon key="m" size={20} color="#0866ff" />], ["email", "Email API", "Email API", <MailIcon key="e" size={18} color="var(--primary)" />], ["whatsapp", "WhatsApp API", "WhatsApp API", <WhatsAppIcon key="w" size={20} />], ["transcription", "Sarvam API", "Sarvam API Key", <KeyRoundIcon key="s" size={18} color="var(--primary)" />]] as const).map(([id, label, page, icon]) => (
                <label key={id} className="ac-api">
                  {icon}<span style={{ flex: 1, minWidth: 0 }}><b>{label}</b><span>{has(id) ? `Client adds it in Settings → ${page}` : `${{ meta: "Meta Lead Ads", email: "Email", whatsapp: "WhatsApp", transcription: "AI transcription" }[id]} is off for this client`}</span></span>
                  <Switch on={has(id)} label={label} onChange={(v) => setAccess(v ? [...access, id] : access.filter((x) => x !== id))} />
                </label>
              ))}
            </div>
          </section>

          {/* 5 — access: the plan has filled it, so it stays folded */}
          <section className="card ac-card">
            <div className="ac-head" style={showAccess ? undefined : { marginBottom: 10 }}>
              <span className="ac-n"><ShieldCheckIcon size={15} /></span>
              <div style={{ flex: 1 }}><b>Access</b><div className="xs muted">{onCount} of {ACCESS_ITEMS.length} features on. Off = hidden from their menu (their data is kept).</div></div>
              <button type="button" className="btn sm" aria-expanded={showAccess} onClick={() => setShowAccess(!showAccess)}>{showAccess ? "Hide" : "Change access"} <ChevronDownIcon size={14} style={{ transform: showAccess ? "rotate(180deg)" : undefined }} /></button>
            </div>
            {showAccess ? <AccessEditor access={access} onChange={setAccess} plan={plan} /> : (
              <div className="row" style={{ gap: 6 }}>{ACCESS.map((g) => <span key={g.title} className="ac-gsum">{g.title} <b>{g.items.filter((a) => has(a.id)).length}/{g.items.length}</b></span>)}</div>
            )}
          </section>
        </div>

        {/* summary */}
        <aside className="ac-side">
          <div className="card ac-sum">
            <div className="ac-logo">{(name.trim() || "New client").split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("")}</div>
            <b className="ac-sname">{name.trim() || "New client"}</b>
            <div className="xs muted">{industry}{city.trim() && ` · ${city.trim()}`}</div>
            <dl className="ac-dl">
              <dt>Plan</dt><dd>{plan}</dd>
              <dt>Seats</dt><dd>{limits.seats} users</dd>
              <dt>Meta app</dt><dd>{has("meta") ? "Client's own" : "Off"}</dd>
              <dt>Email API</dt><dd>{has("email") ? "Client's own" : "Off"}</dd>
              <dt>WhatsApp API</dt><dd>{has("whatsapp") ? "Client's own" : "Off"}</dd>
              <dt>Sarvam API</dt><dd>{has("transcription") ? "Client's own" : "Off"}</dd>
              <dt>Trial</dt><dd>{trial === "0" ? "None" : trial === "30" ? "1 month" : trial === "60" ? "2 months" : `${trial} days`}</dd>
              <dt>Access</dt><dd>{onCount} of {ACCESS_ITEMS.length} on</dd>
              {extras.length > 0 && <><dt>Extras</dt><dd>{extras.length} beyond plan</dd></>}
            </dl>
            {tried && missing.length > 0 && <div className="ac-miss">Fill in {missing.join(", ")}</div>}
            <button className="btn primary" style={{ width: "100%", justifyContent: "center" }} onClick={save}><CheckIcon size={15} /> {editing ? "Save changes" : "Create client"}</button>
            <Link href="/super/clients" className="btn" style={{ width: "100%", justifyContent: "center", marginTop: 6 }}>Cancel</Link>
          </div>
        </aside>
      </div>
      <Modal open={!!login} onClose={done} size="sm" title={`Login for ${name.trim()}`} sub="Send this to the client. The password is not shown again."
        footer={<><button type="button" className="btn ml-auto" onClick={done}>Done</button><button type="button" className="btn primary" onClick={copy}><CopyIcon size={14} /> Copy both</button></>}>
        <div className="kv"><span>Email</span><span>{login?.email}</span></div>
        <div className="kv"><span>Password</span><span className="mono">{login?.password}</span></div>
      </Modal>
    </Page>
  );
}
