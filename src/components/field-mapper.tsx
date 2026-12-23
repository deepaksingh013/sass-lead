"use client";

import { Fragment, useState } from "react";
import { CheckIcon, SparklesIcon } from "lucide-react";
import { Select } from "./select";
import { NewFieldForm } from "./custom-fields";
import { prettyLabel, useLeadCols, type CustomField } from "@/lib/lead-fields";

/** Fixed lead fields a file column or Meta form question can be saved into. */
export const TARGETS: { value: string; label: string; aliases: string[] }[] = [
  { value: "name", label: "Name", aliases: ["name", "fullname", "customername", "leadname", "firstname"] },
  { value: "mobile", label: "Mobile", aliases: ["mobile", "phone", "phonenumber", "mobilenumber", "contact", "contactnumber"] },
  { value: "email", label: "Email", aliases: ["email", "emailaddress", "mail"] },
  { value: "pincode", label: "Pincode", aliases: ["pincode", "pin", "pincodes", "zip", "zipcode", "postcode", "postalcode"] },
  { value: "state", label: "State", aliases: ["state", "province", "region"] },
  { value: "campaign", label: "Campaign / Ad", aliases: ["adname", "campaign", "campaignname", "adsetname"] },
];
export const SKIP = "skip";
export const NEW = "__new";
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** words that give a column away, e.g. "Mobile No", "Customer Name", "WhatsApp number" */
const HINTS: [RegExp, string][] = [
  [/mobile|phone|contact|whatsapp|cell|number/, "mobile"], [/mail/, "email"], [/pin|zip|postal|postcode/, "pincode"],
  [/state|province/, "state"], [/name/, "name"], [/campaign|adname|adset/, "campaign"],
];
export const auto = (col: string, custom: CustomField[]) => {
  const c = norm(col);
  return TARGETS.find((t) => t.aliases.includes(c))?.value
    ?? custom.find((f) => norm(f.label) === c)?.id
    // "what_is_your_budget?" → Budget
    ?? custom.find((f) => norm(f.label).length >= 4 && c.includes(norm(f.label)))?.id
    ?? HINTS.find(([re]) => re.test(c))?.[1]
    ?? SKIP;
};

/**
 * Maps columns from an Excel file or questions from a Meta form to lead fields:
 * the fixed ones (Name, Mobile…), the client's own fields, or a new field made right here.
 * Matches automatically by name; anything else is not imported.
 */
export function FieldMapper({ rows, sourceLabel = "File column", value, onChange }: {
  rows: { col: string; sample?: string }[]; sourceLabel?: string;
  /** pass both to keep the mapping outside (e.g. saved per Meta form) */
  value?: Record<string, string>; onChange?: (m: Record<string, string>) => void;
}) {
  const { custom } = useLeadCols();
  const [own, setOwn] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.col, auto(r.col, custom)])));
  const map = value ?? own;
  const setMap = onChange ?? setOwn;
  const [making, setMaking] = useState<string | null>(null);
  const options = [
    ...TARGETS.map((t) => ({ value: t.value, label: t.label })),
    ...custom.map((f) => ({ value: f.id, label: f.label, sub: f.group ?? "Your field" })),
    { value: NEW, label: "+ New field…", sub: "Make a field for this column" },
    { value: SKIP, label: "Don't import", sub: "Skip this column" },
  ];
  const matched = rows.filter((r) => map[r.col] !== SKIP).length;
  const hasSample = rows.some((r) => r.sample);

  return (
    <>
      <div className="row xs muted" style={{ gap: 6, marginBottom: 8 }}><SparklesIcon size={13} /> {matched} of {rows.length} {sourceLabel.toLowerCase().includes("question") ? "questions" : "columns"} matched. Not in the list? Pick <b>+ New field…</b> to make your own.</div>
      <table className="tbl">
        <thead><tr><th>{sourceLabel}</th>{hasSample && <th>Sample</th>}<th style={{ width: 220 }}>Save into</th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const v = map[r.col] ?? SKIP;
            return (
              <Fragment key={r.col}>
                <tr>
                  <td className="mono small">{r.col}</td>
                  {hasSample && <td className="small muted">{r.sample}</td>}
                  <td>
                    <div className="row nowrap" style={{ gap: 6 }}>
                      <div style={{ flex: 1, minWidth: 0 }}><Select value={making === r.col ? NEW : v} onChange={(x) => (x === NEW ? setMaking(r.col) : (setMap({ ...map, [r.col]: x }), setMaking(null)))} options={options} /></div>
                      {v !== SKIP ? <CheckIcon size={16} color="var(--green)" /> : <span style={{ width: 16 }} />}
                    </div>
                  </td>
                </tr>
                {making === r.col && (
                  <tr><td colSpan={hasSample ? 3 : 2} style={{ background: "#fafbff" }}>
                    <NewFieldForm initial={prettyLabel(r.col)} onCancel={() => setMaking(null)} onCreate={(f) => { setMap({ ...map, [r.col]: f.id }); setMaking(null); }} />
                  </td></tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
