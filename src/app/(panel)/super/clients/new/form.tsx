"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, Building2Icon, CheckIcon, CrownIcon, GaugeIcon, ShieldCheckIcon, UserRoundIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Select } from "@/components/select";
import { AccessEditor, extrasOf } from "@/components/access-editor";
import { useToast } from "@/components/interactive";
import {
  ACCESS_ITEMS, PLANS, PLAN_LIMITS, addClient, newClientId, planAccess, updateClient, useClients,
  type Client, type Limits, type Plan,
} from "@/lib/clients";

const INDUSTRIES = ["Real estate", "Education", "Insurance", "Loans", "Healthcare", "Automobile", "Solar", "Interiors", "Other"];
const PLAN_NOTE: Record<Plan, string> = {
  Starter: "Small team · basic lead work",
  Growth: "Most clients · calls, email, WhatsApp",
  Enterprise: "Everything · branches, own key",
  Custom: "Pick access yourself",
};
const LIMITS: { key: keyof Limits; label: string; unit: string }[] = [
  { key: "seats", label: "User seats", unit: "users" },
  { key: "minutes", label: "Transcription", unit: "min / month" },
  { key: "whatsapp", label: "WhatsApp messages", unit: "/ month" },
  { key: "metaPages", label: "Meta pages", unit: "pages" },
  { key: "branches", label: "Branches", unit: "offices" },
  { key: "keepDays", label: "Keep recordings", unit: "days" },
];


export function ClientForm({ editId }: { editId?: string }) {
  const router = useRouter();
  const toast = useToast();
  const clients = useClients();
  const editing = editId ? clients.find((c) => c.id === editId) : undefined;

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("Real estate");
  const [gstin, setGstin] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("India – Mumbai");
  const [admin, setAdmin] = useState({ name: "", email: "", mobile: "" });
  const [plan, setPlan] = useState<Plan>("Growth");
  const [limits, setLimits] = useState<Limits>(PLAN_LIMITS.Growth);
  const [access, setAccess] = useState<string[]>(planAccess("Growth"));
  const [trial, setTrial] = useState("14");
  const [tried, setTried] = useState(false);

  // fill the form once the saved client is loaded
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    if (!editing || filled) return;
    setName(editing.name); setIndustry(editing.industry); setGstin(editing.gstin); setCity(editing.city); setRegion(editing.region);
    setAdmin(editing.admin); setPlan(editing.plan); setLimits(editing.limits); setAccess(editing.access); setTrial(String(editing.trialDays));
    setFilled(true);
  }, [editing, filled]);

  const pickPlan = (p: Plan) => {
    setPlan(p);
    if (p !== "Custom") { setLimits(PLAN_LIMITS[p]); setAccess(planAccess(p)); }
  };
  const has = (id: string) => access.includes(id) || !!ACCESS_ITEMS.find((a) => a.id === id)?.locked;

  const onCount = ACCESS_ITEMS.filter((a) => has(a.id)).length;
  const extras = extrasOf(access, plan);
  const emailOk = /^\S+@\S+\.\S+$/.test(admin.email.trim());
  const missing = [!name.trim() && "company name", !admin.name.trim() && "admin name", !emailOk && "admin email"].filter(Boolean) as string[];

  const save = () => {
    setTried(true);
    if (missing.length) { document.querySelector(".ac-bad")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const data = {
      name: name.trim(), industry, gstin: gstin.trim().toUpperCase(), city: city.trim(), region, admin: { name: admin.name.trim(), email: admin.email.trim(), mobile: admin.mobile.trim() },
      plan, limits, access: ACCESS_ITEMS.filter((a) => has(a.id)).map((a) => a.id), trialDays: Number(trial),
    };
    if (editing) {
      updateClient(editing.id, { ...data, users: `${editing.users.split("/")[0].trim()} / ${limits.seats}` });
      toast({ title: `${data.name} updated`, sub: "The client sees the change on next refresh" });
    } else {
      const c: Client = { ...data, id: newClientId(data.name), users: `0 / ${limits.seats}`, leads: "0", calls: "—", health: 60, active: "—", status: Number(trial) ? `Trial · ${trial}d` : "Active" };
      addClient(c);
      toast({ title: `${data.name} created`, sub: `Login details sent to ${data.admin.email}` });
    }
    router.push("/super/clients");
  };

  const bad = (v: boolean) => (tried && v ? "ac-bad" : "");
  const title = editing ? `Edit ${editing.name}` : "Add client";

  return (
    <Page title={title} crumb="LeadPilot / Super Admin / Clients" actions={<>
      <Link href="/super/clients" className="btn sm"><ArrowLeftIcon size={14} /> Back</Link>
      <button className="btn primary sm" onClick={save}><CheckIcon size={14} /> {editing ? "Save changes" : "Create client"}</button>
    </>}>
      <div className="ac-wrap">
        <div className="ac-main">
          {/* 1 — company */}
          <section className="card ac-card">
            <div className="ac-head"><span className="ac-n"><Building2Icon size={15} /></span><div><b>Company</b><div className="xs muted">Who the client is</div></div></div>
            <div className="ac-grid">
              <div className={`field ac-span2 ${bad(!name.trim())}`}><label>Company name *</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunrise Homes Pvt Ltd" autoFocus={!editId} /></div>
              <div className="field"><label>Industry</label><Select value={industry} onChange={setIndustry} options={INDUSTRIES} /></div>
              <div className="field"><label>City</label><input className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Pune" /></div>
              <div className="field"><label>GSTIN <span className="faint">(optional)</span></label><input className="input" value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="27ABCDE1234F1Z5" maxLength={15} /></div>
              <div className="field"><label>Data stored in</label><Select value={region} onChange={setRegion} options={["India – Mumbai"]} /></div>
            </div>
          </section>

          {/* 2 — admin login */}
          <section className="card ac-card">
            <div className="ac-head"><span className="ac-n"><UserRoundIcon size={15} /></span><div><b>Admin login</b><div className="xs muted">The first user — they add their own team after this</div></div></div>
            <div className="ac-grid ac-g3">
              <div className={`field ${bad(!admin.name.trim())}`}><label>Admin name *</label><input className="input" value={admin.name} onChange={(e) => setAdmin({ ...admin, name: e.target.value })} placeholder="Full name" /></div>
              <div className={`field ${bad(!emailOk)}`}><label>Email *</label><input className="input" type="email" value={admin.email} onChange={(e) => setAdmin({ ...admin, email: e.target.value })} placeholder="admin@company.in" /></div>
              <div className="field"><label>Mobile</label><input className="input" inputMode="tel" value={admin.mobile} onChange={(e) => setAdmin({ ...admin, mobile: e.target.value.replace(/[^\d+ ]/g, "") })} placeholder="+91 98xxx xxxxx" /></div>
            </div>
            {!editing && <div className="xs muted" style={{ marginTop: 8 }}>A login link is emailed to the admin. They set their own password.</div>}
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
            <div className="ac-grid ac-g3" style={{ marginTop: 12 }}>
              {LIMITS.map((l) => (
                <div key={l.key} className="field"><label>{l.label}</label>
                  <div className="ac-unit"><input className="input" type="number" min={0} value={limits[l.key]} onChange={(e) => setLimits({ ...limits, [l.key]: Math.max(0, Number(e.target.value)) })} /><span>{l.unit}</span></div>
                </div>
              ))}
              <div className="field"><label>Free trial</label><Select value={trial} onChange={setTrial} options={[{ value: "0", label: "No trial — active now" }, { value: "7", label: "7 days" }, { value: "14", label: "14 days" }, { value: "30", label: "30 days" }]} /></div>
            </div>
          </section>

          {/* 4 — access */}
          <section className="card ac-card">
            <div className="ac-head">
              <span className="ac-n"><ShieldCheckIcon size={15} /></span>
              <div style={{ flex: 1 }}><b>Access</b><div className="xs muted">What this client can use. Off = hidden from their menu (their data is kept).</div></div>
            </div>
            <AccessEditor access={access} onChange={setAccess} plan={plan} />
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
              <dt>Transcription</dt><dd>{limits.minutes.toLocaleString("en-IN")} min</dd>
              <dt>Trial</dt><dd>{trial === "0" ? "None" : `${trial} days`}</dd>
              <dt>Access</dt><dd>{onCount} of {ACCESS_ITEMS.length} on</dd>
              {extras.length > 0 && <><dt>Extras</dt><dd>{extras.length} beyond plan</dd></>}
            </dl>
            {tried && missing.length > 0 && <div className="ac-miss">Fill in {missing.join(", ")}</div>}
            <button className="btn primary" style={{ width: "100%", justifyContent: "center" }} onClick={save}><CheckIcon size={15} /> {editing ? "Save changes" : "Create client"}</button>
            <Link href="/super/clients" className="btn" style={{ width: "100%", justifyContent: "center", marginTop: 6 }}>Cancel</Link>
          </div>
        </aside>
      </div>
    </Page>
  );
}
