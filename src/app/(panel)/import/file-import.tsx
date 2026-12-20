"use client";

import { useState } from "react";
import { Badge, Card, Note, Steps } from "@/components/ui";
import { Chips, useToast } from "@/components/interactive";
import { CheckIcon, UploadIcon } from "lucide-react";
import { Select } from "@/components/select";
import { FieldMapper } from "@/components/field-mapper";

const ISSUES: [string, string, string, string, "amber" | "gray" | "red" | "green", string][] = [
  ["12", "Ravi Kulkarni", "98xxxx4410", "Exists in CRM", "amber", "Priya Sharma"],
  ["47", "Meera Joshi", "97xxxx2281", "Exists in CRM", "amber", "Arjun Das"],
  ["88", "Sanjay P.", "99xxxx0912", "Repeated in file", "gray", "—"],
  ["103", "—", "12345", "Invalid mobile", "red", "—"],
  ["211", "Neha K.", "0 98xxx 22 110", "Fixed → +91 98xxx22110", "green", "—"],
];

const FILE_COLUMNS = [
  { col: "full_name", sample: "Ravi Kulkarni" }, { col: "phone_number", sample: "98200 14410" }, { col: "email", sample: "ravi.k@gmail.com" },
  { col: "pincode", sample: "400069" }, { col: "state", sample: "Maharashtra" },
  { col: "address", sample: "12, Sai Krupa, Andheri East" }, { col: "ad_name", sample: "Dec_2BHK_Carousel_v2" },
];

export function FileImport() {
  const toast = useToast();
  const [step, setStep] = useState(2);
  const [assigned, setAssigned] = useState(false);
  return (
    <>
      <Steps items={["Upload", "Map columns", "Clean & check", "Assign & finish"]} done={step} />
      <div className="grid side-main">
        <div className="col">
          <Card title="1 · Upload">
            <div className="dropzone"><div style={{ fontSize: 22 }}><UploadIcon size={14} /></div><b>meta_leads_export_dec.csv</b><div className="xs muted">4,850 rows · 9 columns · 1.2 MB</div></div>
            <div className="col mt12" style={{ gap: 10 }}>
              <div className="field"><label>Lead source</label><Select options={["Meta Ads \u2013 Facebook", "Meta Ads \u2013 Instagram"]} /></div>
              <div className="field"><label>Campaign</label><input className="input" defaultValue="Dec – 2BHK Andheri" /></div>
              <div className="field"><label>Default status</label><Select options={["New", "Pending"]} /></div>
              <div className="xs muted">Meta Ads Manager / Business Suite lead export (.csv, .xlsx) · <span className="link xs">Download sample template</span></div>
            </div>
          </Card>
          <Card title="2 · Columns" sub="where each column is saved">
            <FieldMapper rows={FILE_COLUMNS} />
          </Card>
        </div>
        <div className="col">
          {step < 3 ? (
            <Card title="3 · Clean & check">
              <div className="grid g7" style={{ gap: 8 }}>
                {[["Total rows", "4,850", ""], ["New leads", "4,312", ""], ["Already in CRM", "418", ""], ["Repeated in file", "64", ""], ["Fixed numbers", "236", "+91 / spaces / 0"], ["On DND", "52", "marked, not blocked"], ["Invalid", "56", ""]].map(([l, v, s], i) => (
                  <div key={l} className="card stat" style={i === 6 ? { background: "#fffbeb", borderColor: "#f59e0b" } : undefined}><div className="label">{l}</div><div className="value" style={{ fontSize: 22 }}>{v}</div>{s && <div className="xs muted">{s}</div>}</div>
                ))}
              </div>
              <div className="grid g2 mt16">
                <div className="field"><label>Match duplicates on</label><Chips options={["Mobile", "Email", "Name + City"]} value={["Mobile", "Email"]} multi /></div>
                <div className="field"><label>Duplicates</label><Chips options={["Skip", "Update existing lead", "Import & flag"]} value="Update existing lead" /></div>
              </div>
              <table className="tbl mt12">
                <thead><tr><th>Row</th><th>Name</th><th>Mobile</th><th>Issue</th><th>Existing owner</th></tr></thead>
                <tbody>{ISSUES.map(([r, n, m, i, t, o]) => <tr key={r}><td>{r}</td><td>{n}</td><td>{m}</td><td><Badge tone={t}>{i}</Badge></td><td>{o}</td></tr>)}</tbody>
              </table>
              <div className="row mt12"><button className="btn">Download error rows</button><button className="btn" onClick={() => setStep(1)}>Back</button><button className="btn primary ml-auto" onClick={() => setStep(3)}>Continue to assign →</button></div>
            </Card>
          ) : (
            <Card title="4 · Assign & finish">
              <div className="grid g3">
                <div className="field" style={{ gridColumn: "span 2" }}><label>Assign 4,312 new leads to</label><Select options={["Leave unassigned", "Priya Sharma", "Karan Mehta", "Fatima Khan", "Sneha Iyer", "Arjun Das"]} /></div>
                <div className="field"><label>Status</label><div className="input">New</div></div>
              </div>
              {assigned ? <div className="mt12"><Note tone="green"><CheckIcon size={14} /> 4,312 leads imported into “Dec – 2BHK Andheri” and assigned. 418 existing leads updated · 56 invalid rows skipped.</Note></div> : (
                <div className="row mt16"><button className="btn" onClick={() => setStep(2)}>Back</button><button className="btn primary ml-auto" onClick={() => { setAssigned(true); setStep(4); toast({ title: "Import finished · 4,312 leads", sub: "Undo available for 24 hours", actions: [{ label: "Undo", light: true }] }); }}>Import &amp; assign</button></div>
              )}
            </Card>
          )}
          <Note tone="green">Imported by mistake? Undo the whole import within 24 hours — leads, assignments and tasks are removed together.</Note>
        </div>
      </div>
    </>
  );
}
