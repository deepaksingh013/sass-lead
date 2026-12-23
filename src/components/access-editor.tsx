"use client";

import { LockIcon } from "lucide-react";
import { ACCESS, ACCESS_ITEMS, planAccess, type Plan } from "@/lib/clients";

const RANK = { Starter: 0, Growth: 1, Enterprise: 2 } as const;

export function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`toggle ${on ? "on" : ""}`} onClick={() => onChange(!on)} />;
}

export const hasAccess = (access: string[], id: string) => access.includes(id) || !!ACCESS_ITEMS.find((a) => a.id === id)?.locked;
export const extrasOf = (access: string[], plan: Plan) => ACCESS_ITEMS.filter((a) => hasAccess(access, a.id) && plan !== "Custom" && RANK[a.plan] > RANK[plan]);

/** every feature of the client panel, by section, with on/off switches */
export function AccessEditor({ access, onChange, plan }: { access: string[]; onChange: (next: string[]) => void; plan: Plan }) {
  const has = (id: string) => hasAccess(access, id);
  const toggle = (id: string, on: boolean) => onChange(on ? [...new Set([...access, id])] : access.filter((x) => x !== id));
  const setGroup = (ids: string[], on: boolean) => onChange(on ? [...new Set([...access, ...ids])] : access.filter((x) => !ids.includes(x)));
  const isExtra = (p: keyof typeof RANK) => plan !== "Custom" && RANK[p] > RANK[plan];
  return (
    <>
      <div className="row nowrap ac-tools">
        <button className="btn xs" onClick={() => onChange(ACCESS_ITEMS.map((a) => a.id))}>Turn all on</button>
        {plan !== "Custom" && <button className="btn xs" onClick={() => onChange(planAccess(plan))}>Reset to {plan}</button>}
      </div>
      <div className="ac-groups">
        {ACCESS.map((g) => {
          const free = g.items.filter((a) => !a.locked).map((a) => a.id);
          const n = g.items.filter((a) => has(a.id)).length;
          const all = free.every((id) => has(id));
          return (
            <div key={g.title} className="ac-group">
              <div className="ac-ghead">
                <b>{g.title}</b><span className="ac-count">{n}/{g.items.length}</span>
                {free.length > 0 && <button className="ac-all" onClick={() => setGroup(free, !all)}>{all ? "Turn off all" : "Turn on all"}</button>}
              </div>
              {g.items.map((a) => (
                <label key={a.id} className={`ac-item ${has(a.id) ? "" : "off"}`}>
                  {a.locked ? <span className="ac-lock" title="Always on"><LockIcon size={12} /></span> : <Switch on={has(a.id)} onChange={(v) => toggle(a.id, v)} label={a.label} />}
                  <span className="ac-txt"><span className="ac-l">{a.label}{isExtra(a.plan) && has(a.id) && <em className="ac-extra">Extra</em>}{a.locked && <em className="ac-always">Always on</em>}</span><span className="ac-d">{a.desc}</span></span>
                </label>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );
}
