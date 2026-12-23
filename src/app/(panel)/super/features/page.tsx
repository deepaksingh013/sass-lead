"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckIcon, ChevronRightIcon, RotateCcwIcon } from "lucide-react";
import { Page } from "@/components/shell";
import { Note } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { SearchBox } from "@/components/search";
import { AccessEditor, extrasOf, hasAccess } from "@/components/access-editor";
import { ACCESS_ITEMS, PLANS, PLAN_LIMITS, planAccess, updateClient, useClients, type Limits, type Plan } from "@/lib/clients";

const LIMITS: { key: keyof Limits; label: string }[] = [
  { key: "seats", label: "User seats" },
  { key: "minutes", label: "Transcription min / month" },
  { key: "whatsapp", label: "WhatsApp msgs / month" },
  { key: "metaPages", label: "Meta pages" },
  { key: "branches", label: "Branches" },
  { key: "keepDays", label: "Keep recordings (days)" },
];

/** Super Admin → Client Features: what each client can use, in one place (same switches as Add / Edit client) */
export default function Features() {
  const toast = useToast();
  const clients = useClients();
  const [q, setQ] = useState("");
  const [id, setId] = useState<string>();
  const c = clients.find((x) => x.id === id) ?? clients[0];

  const [plan, setPlan] = useState<Plan>(c.plan);
  const [access, setAccess] = useState<string[]>(c.access);
  const [limits, setLimits] = useState<Limits>(c.limits);
  // load the picked client (and again once the saved list is read)
  useEffect(() => { setPlan(c.plan); setAccess(c.access); setLimits(c.limits); }, [c]);

  const on = (list: string[]) => ACCESS_ITEMS.filter((a) => hasAccess(list, a.id)).map((a) => a.id).sort().join();
  const dirty = plan !== c.plan || on(access) !== on(c.access) || JSON.stringify(limits) !== JSON.stringify(c.limits);
  const pick = (next: string) => {
    if (dirty && !window.confirm("You have unsaved changes. Leave them?")) return;
    setId(next);
  };
  const pickPlan = (p: Plan) => { setPlan(p); if (p !== "Custom") { setAccess(planAccess(p)); setLimits(PLAN_LIMITS[p]); } };
  const save = () => {
    updateClient(c.id, { plan, access: ACCESS_ITEMS.filter((a) => hasAccess(access, a.id)).map((a) => a.id), limits });
    toast({ title: `Saved for ${c.name}`, sub: "They see the change on their next refresh" });
  };
  const extras = extrasOf(access, plan);
  const list = clients.filter((x) => x.name.toLowerCase().includes(q.toLowerCase().trim()));

  return (
    <Page title="Client Features" crumb="LeadPilot / Super Admin / Client Features" actions={
      <button className="btn primary sm" onClick={save} disabled={!dirty}><CheckIcon size={14} /> Save</button>
    }>
      <div className="cf2-wrap">
        <div className="card flush cf2-list">
          <div style={{ padding: 10 }}><SearchBox value={q} onChange={setQ} placeholder="Search client" /></div>
          {list.map((x) => (
            <button key={x.id} className={`cf2-row ${x.id === c.id ? "on" : ""}`} onClick={() => pick(x.id)}>
              <span style={{ flex: 1, minWidth: 0 }}><b>{x.name}</b><span className="xs muted">{x.plan} · {x.access.length}/{ACCESS_ITEMS.length} on</span></span>
              <ChevronRightIcon size={14} />
            </button>
          ))}
        </div>

        <div className="col" style={{ gap: 14, minWidth: 0 }}>
          <section className="card ac-card">
            <div className="ac-head">
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{c.name}</b>
                <div className="xs muted">{ACCESS_ITEMS.filter((a) => hasAccess(access, a.id)).length} of {ACCESS_ITEMS.length} features on{extras.length > 0 && ` · ${extras.length} extra beyond ${plan}`}</div>
              </div>
              <Link className="btn xs" href={`/super/clients/${c.id}`}>Client details</Link>
            </div>
            <div className="ac-plans">
              {PLANS.map((p) => (
                <button key={p} type="button" className={`ac-plan ${plan === p ? "on" : ""}`} onClick={() => pickPlan(p)}>
                  <b>{p}</b><span>{p === "Custom" ? "Pick access yourself" : `${PLAN_LIMITS[p].seats} seats · ${planAccess(p).length} features`}</span>
                </button>
              ))}
            </div>
            <div className="cf2-limits">
              {LIMITS.map((l) => (
                <div key={l.key} className="field"><label>{l.label}</label>
                  <input className="input" type="number" min={0} value={limits[l.key]} onChange={(e) => setLimits({ ...limits, [l.key]: Math.max(0, Number(e.target.value)) })} />
                </div>
              ))}
            </div>
          </section>

          <section className="card ac-card">
            <div className="ac-head"><div><b>Access</b><div className="xs muted">Off = hidden from the client&apos;s menu. Their data is kept.</div></div></div>
            <AccessEditor access={access} onChange={setAccess} plan={plan} />
          </section>
          <Note>Turning off a feature hides it for the client but keeps their data (recordings, transcripts) for 30 days.</Note>
        </div>
      </div>

      {dirty && (
        <div className="cf2-bar">
          <span>Unsaved changes for <b>{c.name}</b></span>
          <button className="btn sm" onClick={() => { setPlan(c.plan); setAccess(c.access); setLimits(c.limits); }}><RotateCcwIcon size={14} /> Undo</button>
          <button className="btn primary sm" onClick={save}><CheckIcon size={14} /> Save</button>
        </div>
      )}
    </Page>
  );
}
