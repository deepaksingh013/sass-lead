"use client";

import { useState } from "react";
import { CheckIcon, SparklesIcon } from "lucide-react";
import { Select } from "./select";

/** Fixed lead fields a file column or Meta form question can be saved into. */
const TARGETS: { value: string; label: string; aliases: string[] }[] = [
  { value: "name", label: "Name", aliases: ["name", "fullname", "customername", "leadname", "firstname"] },
  { value: "mobile", label: "Mobile", aliases: ["mobile", "phone", "phonenumber", "mobilenumber", "contact", "contactnumber"] },
  { value: "email", label: "Email", aliases: ["email", "emailaddress", "mail"] },
  { value: "pincode", label: "Pincode", aliases: ["pincode", "pin", "pincodes", "zip", "zipcode", "postcode", "postalcode"] },
  { value: "state", label: "State", aliases: ["state", "province", "region"] },
  { value: "campaign", label: "Campaign / Ad", aliases: ["adname", "campaign", "campaignname", "adsetname"] },
];
const SKIP = "skip";
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const auto = (col: string) => TARGETS.find((t) => t.aliases.includes(norm(col)))?.value ?? SKIP;

/**
 * Maps columns from an Excel file or questions from a Meta form to the CRM's fixed lead fields.
 * Matches automatically by name; anything else is not imported.
 */
export function FieldMapper({ rows, sourceLabel = "File column" }: { rows: { col: string; sample?: string }[]; sourceLabel?: string }) {
  const [map, setMap] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.col, auto(r.col)])));
  const options = [...TARGETS.map((t) => ({ value: t.value, label: t.label })), { value: SKIP, label: "Don't import", sub: "Skip this column" }];
  const matched = rows.filter((r) => map[r.col] !== SKIP).length;
  const hasSample = rows.some((r) => r.sample);

  return (
    <>
      <div className="row xs muted" style={{ gap: 6, marginBottom: 8 }}><SparklesIcon size={13} /> {matched} of {rows.length} columns matched automatically. Change any if needed.</div>
      <table className="tbl">
        <thead><tr><th>{sourceLabel}</th>{hasSample && <th>Sample</th>}<th style={{ width: 220 }}>Save into</th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const v = map[r.col] ?? SKIP;
            return (
              <tr key={r.col}>
                <td className="mono small">{r.col}</td>
                {hasSample && <td className="small muted">{r.sample}</td>}
                <td>
                  <div className="row nowrap" style={{ gap: 6 }}>
                    <div style={{ flex: 1, minWidth: 0 }}><Select value={v} onChange={(x) => setMap({ ...map, [r.col]: x })} options={options} /></div>
                    {v !== SKIP ? <CheckIcon size={16} color="var(--green)" /> : <span style={{ width: 16 }} />}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
