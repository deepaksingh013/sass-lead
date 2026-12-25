"use client";

import { useState, type ReactNode } from "react";
import { CheckCircle2Icon, CopyIcon, EyeIcon, EyeOffIcon, LockIcon } from "lucide-react";
import { useToast } from "./interactive";

export interface ApiField {
  key: string;
  label: string;
  hint: string;
  ph: string;
  /** hidden while typing, never kept: only the last 4 characters are shown after saving */
  secret?: boolean;
  numeric?: boolean;
  /** what is wrong with the value, "" when it is fine */
  check: (v: string) => string;
}

/** One card where the client adds, changes or removes their own API. The page owns the values. */
export function OwnApiCard({ icon, title, sub, saved, rows, fields, start, last4, note, picker, onSave, onRemove }: {
  icon: ReactNode; title: string; sub: string;
  /** already added: shows `rows` with Change / Remove instead of the form */
  saved: boolean;
  rows: [string, string][];
  fields: ApiField[];
  /** what the form starts with when changing */
  start: Record<string, string>;
  /** the saved secret can stay: its last 4 characters. Leave out when a new one is needed */
  last4?: string;
  note?: ReactNode;
  /** something to choose above the fields, e.g. the provider */
  picker?: ReactNode;
  onSave: (v: Record<string, string>) => void;
  onRemove: () => void;
}) {
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState<Record<string, string>>({});
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const val = (k: string) => f[k] ?? "";
  const bad = (x: ApiField) => (x.secret && last4 && !val(x.key).trim() ? "" : x.check(val(x.key).trim()));
  const close = () => { setEdit(false); setF({}); setShow(false); setTried(false); };
  const save = () => {
    setTried(true);
    if (fields.some(bad)) return;
    onSave(Object.fromEntries(fields.map((x) => [x.key, val(x.key).trim()])));
    close();
  };
  return (
    <div className="card wa-setup">
      <div className="row nowrap" style={{ gap: 12 }}>
        {icon}
        <div style={{ flex: 1 }}><b style={{ fontSize: 15 }}>{title}</b><div className="small muted">{sub}</div></div>
        {saved ? <span className="badge t-green"><CheckCircle2Icon size={13} /> Added</span> : <span className="badge t-amber">Not added</span>}
      </div>
      {saved && !edit ? (<>
        <div>{rows.map(([k, v]) => <div key={k} className="kv"><span>{k}</span><span>{v}</span></div>)}</div>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn" onClick={() => { setF(start); setEdit(true); }}>Change</button>
          <button type="button" className="btn ghost" style={{ color: "var(--red)" }} onClick={onRemove}>Remove</button>
        </div>
      </>) : (<>
        {picker}
        <div className="grid g2">
          {fields.map((x) => {
            const err = tried ? bad(x) : "";
            return (
              <div key={x.key} className="field"><label htmlFor={`oa-${x.key}`}>{x.label}</label>
                <div className="row nowrap" style={{ gap: 6 }}>
                  <input id={`oa-${x.key}`} className="input" autoComplete={x.secret ? "new-password" : "off"} type={x.secret && !show ? "password" : "text"} inputMode={x.numeric ? "numeric" : undefined}
                    value={val(x.key)} placeholder={x.secret && last4 ? `Leave empty to keep ••••${last4}` : x.ph} aria-invalid={!!err} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} />
                  {x.secret && <button type="button" className="btn" aria-label={show ? `Hide ${x.label}` : `Show ${x.label}`} onClick={() => setShow(!show)}>{show ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}</button>}
                </div>
                <div className="xs" style={{ color: err ? "var(--red)" : "var(--muted)" }}>{err || x.hint}</div>
              </div>
            );
          })}
        </div>
        {note}
        <div className="row" style={{ gap: 8 }}>
          <span className="xs muted row" style={{ gap: 5 }}><LockIcon size={12} /> Only the last 4 characters are shown after saving</span>
          {edit && <button type="button" className="btn ml-auto" onClick={close}>Cancel</button>}
          <button type="button" className={`btn primary ${edit ? "" : "ml-auto"}`} onClick={save}>Save</button>
        </div>
      </>)}
    </div>
  );
}

/** a value to paste somewhere else, with a Copy button */
export function CopyRow({ label, hint, value }: { label: string; hint: string; value: string }) {
  const toast = useToast();
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); toast({ title: `${label} copied` }); }
    catch { toast({ title: "Could not copy", sub: "Select the text and copy it by hand" }); }
  };
  return (
    <div className="field"><label>{label}</label>
      <div className="row nowrap" style={{ gap: 6 }}>
        <input className="input mono" readOnly value={value} aria-label={label} onFocus={(e) => e.target.select()} />
        <button type="button" className="btn" aria-label={`Copy ${label}`} onClick={copy}><CopyIcon size={14} /> Copy</button>
      </div>
      <div className="xs muted">{hint}</div>
    </div>
  );
}
