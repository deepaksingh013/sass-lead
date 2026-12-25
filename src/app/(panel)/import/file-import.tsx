"use client";

import Link from "next/link";
import { Fragment, useMemo, useRef, useState } from "react";
import {
  AlertTriangleIcon, ArrowLeftIcon, ArrowRightIcon, CheckCircle2Icon, CheckIcon, CopyIcon, DownloadIcon, FileSpreadsheetIcon, LockIcon,
  HistoryIcon, LightbulbIcon, ListChecksIcon, PlusIcon, RotateCcwIcon, SparklesIcon, UploadCloudIcon, UserIcon, UsersIcon, XCircleIcon, XIcon,
} from "lucide-react";
import { useUser } from "@/components/shell";
import { useToast } from "@/components/interactive";
import { Select } from "@/components/select";
import { NewFieldForm } from "@/components/custom-fields";
import { NEW, SKIP, TARGETS, auto } from "@/components/field-mapper";
import { ALL_LEADS, CAMPAIGNS, PICK_USERS, SAMPLE_LEADS, type Lead } from "@/lib/data";
import { isPincode, prettyLabel, saveLeadCols, stateFromPincode, useLeadCols } from "@/lib/lead-fields";
import { cleanValue, fieldText } from "@/lib/field-types";
import { addImportedLeads, removeImportedLeads, useImportBatches, useImportedLeads } from "@/lib/imported-leads";
import { useStatusConfig } from "@/lib/status-config";

/* ---------- reading the file ---------- */
type Sheet = { name: string; head: string[]; rows: string[][] };

/** CSV with quotes, commas inside quotes and Windows line ends */
function parseCSV(text: string): string[][] {
  const out: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === "," || c === ";" || c === "\t") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some((x) => x.trim())) out.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim())) out.push(row);
  return out;
}
const cellText = (v: unknown) => (v == null ? "" : v instanceof Date ? v.toLocaleDateString("en-IN") : String(v)).trim();

async function readFile(file: File): Promise<Sheet> {
  let grid: string[][];
  if (/\.(xlsx)$/i.test(file.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    grid = (await readSheet(file)).map((r) => r.map(cellText));
  } else if (/\.(csv|txt)$/i.test(file.name)) {
    grid = parseCSV((await file.text()).replace(/^\uFEFF/, "")).map((r) => r.map(cellText));
  } else throw new Error("Please choose an Excel (.xlsx) or CSV file. Old .xls files: open in Excel and “Save as .xlsx”.");
  if (grid.length < 2) throw new Error("This file has no leads. The first row should be column names, then one lead per row.");
  const width = Math.max(...grid.map((r) => r.length));
  const head = Array.from({ length: width }, (_, i) => grid[0][i] || `Column ${i + 1}`);
  return { name: file.name, head, rows: grid.slice(1).map((r) => Array.from({ length: width }, (_, i) => r[i] ?? "")) };
}

/** a ready-made file to try the import with */
const SAMPLE: Sheet = {
  name: "sample_leads.xlsx",
  head: ["full_name", "phone_number", "email", "pincode", "state", "address", "budget", "preferred_bhk", "ad_name"],
  rows: [
    ["Ravi Kulkarni", "98200 14410", "ravi.k@gmail.com", "400069", "Maharashtra", "12, Sai Krupa, Andheri East", "₹85 lakh", "2 BHK", "Dec_2BHK_Carousel_v2"],
    ["Sunita Patil", "+91 97654 33210", "sunita.p@yahoo.com", "411045", "", "Baner, Pune", "₹60 lakh", "1 BHK", "Dec_2BHK_Carousel_v2"],
    ["Arjun Mehra", "9988776655", "", "560066", "Karnataka", "Whitefield", "₹1.2 Cr", "3 BHK", "Skyline_Video_15s"],
    ["Neha Kapoor", "0 98111 22110", "neha.k@gmail.com", "110017", "", "Saket", "", "2 BHK", "Skyline_Video_15s"],
    ["Imran Shaikh", "9123456780", "imran.s@outlook.com", "", "", "", "₹45 lakh", "1 BHK", "Price_Sheet_IG"],
    ["Pallavi Joshi", "8899001122", "", "380015", "Gujarat", "Satellite, Ahmedabad", "₹70 lakh", "2 BHK", "Price_Sheet_IG"],
    ["Sanjay P.", "9900112233", "", "400053", "Maharashtra", "", "", "", "Price_Sheet_IG"],
    ["Sanjay P.", "99001 12233", "", "400053", "Maharashtra", "", "", "", "Price_Sheet_IG"],
    ["", "12345", "", "", "", "", "", "", "Dec_2BHK_Carousel_v2"],
    ["Meghna Rao", "7700112244", "meghna.rao@gmail.com", "500081", "Telangana", "Gachibowli", "₹95 lakh", "3 BHK", "Skyline_Video_15s"],
    ["Karthik Iyer", "9445566778", "", "600040", "", "Anna Nagar", "₹80 lakh", "2 BHK", "Skyline_Video_15s"],
    ["Ritu Sharma", "9811122334", "ritu.s@gmail.com", "201301", "Uttar Pradesh", "Sector 62, Noida", "", "2 BHK", "Dec_2BHK_Carousel_v2"],
  ],
};

/* ---------- checking rows ---------- */
const mobileOf = (v: string) => { let d = v.replace(/\D/g, ""); if (d.length > 10 && (d.startsWith("91") || d.startsWith("0"))) d = d.slice(d.length - 10); return d; };
const validMobile = (d: string) => /^[6-9]\d{9}$/.test(d);
const keyOf = (m: string) => `${m.slice(0, 2)}${m.slice(-4)}`; // CRM numbers are stored as 98xxxx4410
type RowCheck = { i: number; mobile: string; problem: "" | "invalid" | "repeat" | "exists" };
type Dupes = "skip" | "update" | "add";
const STEPS = ["Upload file", "Match columns", "Check leads", "Finish"];

export function FileImport() {
  const user = useUser();
  const toast = useToast();
  const lf = useLeadCols();
  const { statuses } = useStatusConfig();
  const imported = useImportedLeads();
  const fileInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState(false);
  const [campaign, setCampaign] = useState(CAMPAIGNS[0].name);
  const [newCampaign, setNewCampaign] = useState("");
  const [map, setMap] = useState<Record<number, string>>({});
  const [making, setMaking] = useState<number | null>(null);
  const [dupes, setDupes] = useState<Dupes>("skip");
  const [assign, setAssign] = useState<"none" | "one">("none");
  const [person, setPerson] = useState("");
  const [done, setDone] = useState<{ ids: string[]; added: number; updated: number; skipped: number } | null>(null);
  const isAgent = user?.role === "agent";

  const load = (s: Sheet) => {
    setSheet(s); setError("");
    // each field gets one column (first match wins); campaign is chosen above, so ad-name columns are left out
    const taken = new Set<string>();
    setMap(Object.fromEntries(s.head.map((h, i) => {
      const v = auto(h, lf.custom);
      if (v === SKIP || v === "campaign" || taken.has(v)) return [i, SKIP];
      taken.add(v); return [i, v];
    })));
  };
  const pick = async (f?: File | null) => {
    if (!f) return;
    setLoading(true);
    try { load(await readFile(f)); } catch (e) { setSheet(null); setError(e instanceof Error ? e.message : "Could not read this file."); }
    setLoading(false);
  };
  const template = () => {
    const cols = ["Name", "Mobile", "Email", "Pincode", "State", ...lf.custom.map((c) => c.label)];
    const blob = new Blob(["\uFEFF" + cols.join(",") + "\nRavi Kulkarni,9820014410,ravi.k@gmail.com,400069,Maharashtra" + ",".repeat(lf.custom.length) + "\n"], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "leads_template.csv"; a.click(); URL.revokeObjectURL(a.href);
  };

  // where each column goes
  const colOf = (target: string) => { const e = Object.entries(map).find(([, v]) => v === target); return e ? Number(e[0]) : -1; };
  const mobileCol = colOf("mobile");
  const nameCol = colOf("name");
  const matched = Object.values(map).filter((v) => v !== SKIP && v !== NEW).length;
  const used = (v: string) => Object.values(map).filter((x) => x === v).length > 1 && v !== SKIP && v !== NEW;
  /** a value as it will look in the CRM */
  const shown = (target: string, raw: string) => { const f = lf.custom.find((c) => c.id === target); return f && raw ? fieldText(f, raw) : raw; };
  const fieldLabel = (v: string) => TARGETS.find((t) => t.value === v)?.label ?? lf.custom.find((c) => c.id === v)?.label ?? "";

  // check every row: wrong number, repeated in the file, already in the CRM
  const checks = useMemo<RowCheck[]>(() => {
    if (!sheet || mobileCol < 0) return [];
    const crm = new Set([...ALL_LEADS, ...SAMPLE_LEADS, ...imported].map((l) => keyOf(l.mobile.replace(/x/g, "0"))));
    const seen = new Set<string>();
    return sheet.rows.map((r, i) => {
      const m = mobileOf(r[mobileCol] ?? "");
      if (!validMobile(m)) return { i, mobile: m, problem: "invalid" as const };
      if (seen.has(m)) return { i, mobile: m, problem: "repeat" as const };
      seen.add(m);
      return { i, mobile: m, problem: crm.has(keyOf(m)) ? ("exists" as const) : ("" as const) };
    });
  }, [sheet, mobileCol, imported]);
  const n = (p: RowCheck["problem"]) => checks.filter((c) => c.problem === p).length;
  const ready = n("");
  const willAdd = ready + (dupes === "add" ? n("exists") : 0);
  const campaignName = campaign === "__new" ? newCampaign.trim() : campaign;

  const canNext = step === 0 ? !!sheet && !!campaignName : step === 1 ? mobileCol >= 0 && making === null : step === 2 ? willAdd > 0 || (dupes === "update" && n("exists") > 0) : true;

  const finish = () => {
    if (!sheet) return;
    const ts = Date.now().toString(36);
    const owner = assign === "one" && person ? person : isAgent ? user?.name ?? null : null;
    const get = (r: string[], target: string) => { const c = colOf(target); return c >= 0 ? (r[c] ?? "").trim() : ""; };
    const rows = checks.filter((c) => c.problem === "" || (c.problem === "exists" && dupes === "add"));
    const leads: Lead[] = []; const emails: Record<string, string> = {}; const values = { ...lf.values }; const extra = { ...lf.extra };
    rows.forEach((c, k) => {
      const r = sheet.rows[c.i]; const id = `imp-${ts}-${k}`;
      leads.push({ id, name: get(r, "name") || `Lead ${c.mobile.slice(-4)}`, mobile: `${c.mobile.slice(0, 2)}xxxx${c.mobile.slice(-4)}`, campaign: campaignName, status: "new", owner, role: owner ? "Telecaller" : "", activity: "Just now", activitySub: "Imported", recordings: 0 });
      const email = get(r, "email"); if (email) emails[id] = email;
      const pin = get(r, "pincode").replace(/\D/g, ""); const st = get(r, "state") || stateFromPincode(pin);
      if (pin || st) values[id] = { pincode: isPincode(pin) ? pin : "", state: st };
      // each value is saved the way its field needs it ("2bhk" → 2 BHK, "₹85 lakh" → 8500000); text that does not fit is kept as it is
      const own = Object.fromEntries(lf.custom.map((f) => { const raw = get(r, f.id); return [f.id, cleanValue(f, raw) || raw]; }).filter(([, v]) => v));
      if (Object.keys(own).length) extra[id] = own;
    });
    saveLeadCols({ values, extra });
    const ids = addImportedLeads(leads, emails, { file: sheet.name, campaign: campaignName });
    setDone({ ids, added: leads.length, updated: dupes === "update" ? n("exists") : 0, skipped: n("invalid") + n("repeat") + (dupes === "skip" ? n("exists") : 0) });
  };
  const restart = () => { setStep(0); setSheet(null); setMap({}); setDone(null); setDupes("skip"); setAssign("none"); setPerson(""); setError(""); };

  /* ---------- done ---------- */
  if (done) {
    return (
      <div className="im-layout"><div className="card im-done">
        <CheckCircle2Icon size={46} color="var(--green)" />
        <h2>{done.added.toLocaleString("en-IN")} leads added</h2>
        <div className="muted">to <b>{campaignName}</b>{assign === "one" && person ? <> · given to <b>{person}</b></> : " · not assigned yet"}</div>
        <div className="row" style={{ gap: 8, justifyContent: "center" }}>
          {done.updated > 0 && <span className="badge t-blue">{done.updated} existing leads updated</span>}
          {done.skipped > 0 && <span className="badge t-gray">{done.skipped} rows skipped</span>}
        </div>
        <div className="row" style={{ gap: 8, justifyContent: "center", marginTop: 8 }}>
          <Link href="/leads" className="btn primary">Open All Leads <ArrowRightIcon size={15} /></Link>
          <button className="btn" onClick={restart}><UploadCloudIcon size={15} /> Import another file</button>
          <button className="btn ghost" style={{ color: "var(--red)" }} onClick={() => { removeImportedLeads(done.ids); toast({ title: "Import undone", sub: `${done.added} leads removed` }); restart(); }}><RotateCcwIcon size={14} /> Undo import</button>
        </div>
      </div>
      <SidePanel step={4} /></div>
    );
  }

  return (
    <div className="im-layout">
    <div className="im">
      {/* stepper */}
      <ol className="im-steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i < step ? "done" : i === step ? "on" : ""}>
            <button disabled={i > step} onClick={() => i < step && setStep(i)}><span>{i < step ? <CheckIcon size={13} /> : i + 1}</span>{s}</button>
          </li>
        ))}
      </ol>

      {/* ---------- 1 · upload ---------- */}
      {step === 0 && (
        <div className="card col" style={{ gap: 16 }}>
          <div>
            <h3 className="im-h">Upload your file</h3>
            <div className="small muted">Excel (.xlsx) or CSV. The first row should have the column names. Any columns are fine, you match them in the next step.</div>
          </div>
          {!sheet ? (
            <div className={`im-drop ${drag ? "drag" : ""}`} onClick={() => fileInput.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}>
              <UploadCloudIcon size={36} />
              <b>{loading ? "Reading your file…" : "Drop your file here"}</b>
              <span className="small muted">or</span>
              <span className="btn primary sm">Choose file</span>
              <span className="xs muted">.xlsx or .csv · up to 50,000 rows</span>
            </div>
          ) : (
            <div className="im-file">
              <FileSpreadsheetIcon size={28} color="var(--green)" />
              <div style={{ flex: 1, minWidth: 0 }}><b>{sheet.name}</b><div className="small muted">{sheet.rows.length.toLocaleString("en-IN")} leads · {sheet.head.length} columns</div></div>
              <button className="btn sm" onClick={() => { setSheet(null); fileInput.current?.click(); }}>Change file</button>
              <button className="lv-icon" aria-label="Remove file" onClick={() => setSheet(null)}><XIcon size={15} /></button>
            </div>
          )}
          <input ref={fileInput} type="file" hidden accept=".xlsx,.csv,.txt" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          {error && <div className="im-error"><XCircleIcon size={16} /> {error}</div>}
          {!sheet && (
            <div className="row small" style={{ gap: 16 }}>
              <button className="link row" style={{ gap: 5 }} onClick={() => load(SAMPLE)}><SparklesIcon size={14} /> Try with a sample file</button>
              <button className="link row" style={{ gap: 5 }} onClick={template}><DownloadIcon size={14} /> Download blank template</button>
            </div>
          )}

          {sheet && (
            <div className="im-q">
              <label className="b">Which campaign are these leads for?</label>
              <div className="row" style={{ gap: 8 }}>
                <div style={{ width: 300 }}><Select value={campaign} onChange={setCampaign} options={[...CAMPAIGNS.map((c) => c.name), { value: "__new", label: "+ New campaign…" }]} /></div>
                {campaign === "__new" && <input className="input" style={{ width: 260 }} autoFocus value={newCampaign} onChange={(e) => setNewCampaign(e.target.value)} placeholder="e.g. Diwali Walk-ins 2026" />}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------- 2 · match columns ---------- */}
      {step === 1 && sheet && (
        <div className="card col" style={{ gap: 14 }}>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <h3 className="im-h">Match your columns</h3>
              <div className="small muted">For each column in your file, pick where to save it. We matched what we could. Column not in the list? Choose <b>+ New field</b>.</div>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <span className="ud-pill ok"><CheckIcon size={11} /> {matched} matched</span>
              {sheet.head.length - matched > 0 && <span className="ud-pill" style={{ background: "#f1f5f9", color: "var(--muted)" }}>{sheet.head.length - matched} not imported</span>}
            </div>
          </div>
          {mobileCol < 0 && <div className="im-error"><AlertTriangleIcon size={16} /> Pick which column has the <b>mobile number</b>. It is needed for every lead.</div>}
          {mobileCol >= 0 && nameCol < 0 && <div className="im-warn"><AlertTriangleIcon size={15} /> No <b>Name</b> column picked. Leads will be named by their number.</div>}

          <div className="im-map">
            <div className="im-map-h"><span>Column in your file</span><span /><span>Save as</span></div>
            {sheet.head.map((h, i) => {
              const v = map[i] ?? SKIP;
              const samples = sheet.rows.map((r) => r[i]).filter(Boolean).slice(0, 2);
              return (
                <Fragment key={i}>
                  <div className={`im-map-row ${v === SKIP ? "skip" : ""}`}>
                    <div style={{ minWidth: 0 }}>
                      <b className="small">{prettyLabel(h)}</b>
                      <div className="xs muted im-samples">{samples.length ? samples.join(" · ") : "empty column"}</div>
                    </div>
                    <ArrowRightIcon size={16} className="im-arrow" />
                    <div className="row nowrap" style={{ gap: 8 }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Select value={making === i ? NEW : v} onChange={(x) => (x === NEW ? setMaking(i) : (setMap({ ...map, [i]: x }), setMaking(null)))}
                          options={[
                            ...TARGETS.filter((t) => t.value !== "campaign").map((t) => ({ value: t.value, label: t.label, sub: t.value === "mobile" ? "needed" : undefined })),
                            ...lf.custom.map((f) => ({ value: f.id, label: f.label, sub: f.group ?? "your field" })),
                            { value: NEW, label: "+ New field…", sub: "make your own" },
                            { value: SKIP, label: "Don't import", sub: "leave this column out" },
                          ]} />
                      </div>
                      {used(v) ? <span title={`Two columns go into ${fieldLabel(v)}`}><AlertTriangleIcon size={16} color="var(--amber)" /></span>
                        : v !== SKIP ? <CheckCircle2Icon size={17} color="var(--green)" /> : <span style={{ width: 17 }} />}
                    </div>
                  </div>
                  {making === i && (
                    <div className="im-newfield">
                      <NewFieldForm initial={prettyLabel(h)} samples={sheet.rows.map((r) => r[i] ?? "")} onCancel={() => setMaking(null)} onCreate={(f) => { setMap({ ...map, [i]: f.id }); setMaking(null); toast({ title: `Field “${f.label}” made`, sub: "It now shows on every lead" }); }} />
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* ---------- 3 · check ---------- */}
      {step === 2 && sheet && (
        <div className="card col" style={{ gap: 16 }}>
          <div>
            <h3 className="im-h">Check your leads</h3>
            <div className="small muted">We cleaned the numbers (+91, spaces, leading 0) and looked for problems.</div>
          </div>
          <div className="im-tiles">
            <div className="im-tile" style={{ ["--c" as string]: "#16a34a" }}><CheckCircle2Icon size={18} /><b>{ready}</b><span>Ready to add</span></div>
            <div className="im-tile" style={{ ["--c" as string]: "#2563eb" }}><UsersIcon size={18} /><b>{n("exists")}</b><span>Already in CRM</span></div>
            <div className="im-tile" style={{ ["--c" as string]: "#a16207" }}><CopyIcon size={18} /><b>{n("repeat")}</b><span>Repeated in file</span></div>
            <div className="im-tile" style={{ ["--c" as string]: "#dc2626" }}><XCircleIcon size={18} /><b>{n("invalid")}</b><span>Wrong mobile number</span></div>
          </div>

          {n("exists") > 0 && (
            <div className="im-q">
              <label className="b">{n("exists")} lead{n("exists") > 1 ? "s are" : " is"} already in the CRM. What should we do?</label>
              <div className="im-choices">
                {([["skip", "Skip them", "Keep the CRM as it is (recommended)"], ["update", "Update them", "Fill in new details from the file"], ["add", "Add them again", "Makes a second copy"]] as const).map(([v, t, s]) => (
                  <button key={v} className={`im-choice ${dupes === v ? "on" : ""}`} onClick={() => setDupes(v)}><span className="im-radio" /><span><b className="small">{t}</b><span className="xs muted" style={{ display: "block" }}>{s}</span></span></button>
                ))}
              </div>
            </div>
          )}
          {(n("invalid") > 0 || n("repeat") > 0) && <div className="small muted">Rows with a wrong number, or repeated in the file, are left out.</div>}

          <div>
            <div className="small b" style={{ marginBottom: 6 }}>First rows</div>
            <div className="tbl-wrap im-preview">
              <table className="tbl">
                <thead><tr><th>Row</th><th>Result</th>{sheet.head.map((h, i) => (map[i] && map[i] !== SKIP ? <th key={i}>{fieldLabel(map[i])}</th> : null))}</tr></thead>
                <tbody>
                  {checks.slice(0, 8).map((c) => (
                    <tr key={c.i}>
                      <td className="muted small">{c.i + 2}</td>
                      <td>{c.problem === "" ? <span className="badge t-green">Ready</span> : c.problem === "exists" ? <span className="badge t-blue">In CRM</span> : c.problem === "repeat" ? <span className="badge t-amber">Repeated</span> : <span className="badge t-red">Wrong number</span>}</td>
                      {sheet.head.map((h, i) => (map[i] && map[i] !== SKIP ? <td key={i} className="small nowrap-text">{map[i] === "mobile" ? (validMobile(c.mobile) ? `+91 ${c.mobile}` : sheet.rows[c.i][i] || "—") : shown(map[i], sheet.rows[c.i][i]) || <span className="faint">—</span>}</td> : null))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {checks.length > 8 && <div className="xs muted mt8">…and {checks.length - 8} more rows</div>}
          </div>
        </div>
      )}

      {/* ---------- 4 · finish ---------- */}
      {step === 3 && sheet && (
        <div className="card col" style={{ gap: 18 }}>
          <h3 className="im-h">Who gets these leads?</h3>
          {isAgent ? <div className="small">They will be added to <b>your</b> leads.</div> : (
            <div className="im-choices">
              <button className={`im-choice ${assign === "none" ? "on" : ""}`} onClick={() => setAssign("none")}><span className="im-radio" /><span><b className="small">Nobody for now</b><span className="xs muted" style={{ display: "block" }}>Assign later from All Leads</span></span></button>
              <button className={`im-choice ${assign === "one" ? "on" : ""}`} onClick={() => setAssign("one")}><span className="im-radio" /><span><b className="small">Give all to one person</b><span className="xs muted" style={{ display: "block" }}>Pick the telecaller</span></span></button>
            </div>
          )}
          {assign === "one" && !isAgent && (
            <div style={{ width: 320 }}><Select value={person} onChange={setPerson} options={[{ value: "", label: "Choose a person…" }, ...PICK_USERS.filter((u) => !u.leave).map((u) => ({ value: u.name, label: u.name, sub: `${u.pending} pending` }))]} /></div>
          )}
          <div className="row small" style={{ gap: 6 }}><LockIcon size={13} color="var(--muted)" /> Every lead starts as <b>{statuses.find((s) => s.id === "new")?.name ?? "New"}</b></div>

          <div className="im-summary">
            <div className="im-sum-row"><FileSpreadsheetIcon size={15} /> File <b>{sheet.name}</b></div>
            <div className="im-sum-row"><SparklesIcon size={15} /> Campaign <b>{campaignName}</b></div>
            <div className="im-sum-row"><CheckIcon size={15} /> Saving <b>{matched} columns</b> {lf.custom.some((f) => Object.values(map).includes(f.id)) && <span className="xs muted">(incl. your own fields)</span>}</div>
            <div className="im-sum-row"><UserIcon size={15} /> Given to <b>{isAgent ? "you" : assign === "one" ? person || "…" : "nobody yet"}</b></div>
            <div className="im-sum-big"><b>{willAdd.toLocaleString("en-IN")}</b> new leads will be added{dupes === "update" && n("exists") > 0 ? ` · ${n("exists")} updated` : ""}</div>
          </div>
        </div>
      )}

      {/* footer */}
      <div className="im-foot">
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}><ArrowLeftIcon size={15} /> Back</button>}
        <span className="small muted ml-auto">
          {step === 0 && !sheet ? "Upload a file to start" : step === 1 && mobileCol < 0 ? "Pick the mobile number column" : step === 1 && making !== null ? "Finish making the new field" : step === 3 && assign === "one" && !person ? "Choose a person" : ""}
        </span>
        {step < 3
          ? <button className="btn primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Next: {STEPS[step + 1]} <ArrowRightIcon size={15} /></button>
          : <button className="btn primary" disabled={!willAdd && !(dupes === "update" && n("exists") > 0) || (assign === "one" && !person)} onClick={finish}><PlusIcon size={15} /> Import {willAdd.toLocaleString("en-IN")} leads</button>}
      </div>
    </div>
    <SidePanel step={step} />
    </div>
  );
}

/* ---------- right side: tips for this step, the fields, recent imports ---------- */
const TIPS: string[][] = [
  ["Keep one lead per row, with column names in the first row.", "A mobile number is the only must-have column.", "Numbers with +91, spaces or a leading 0 are fine, we clean them.", "Any extra columns (Budget, City, Course…) can be saved as your own fields."],
  ["A green tick means the column will be saved.", "“Don't import” leaves that column out.", "Column not in the list? Pick “+ New field” and it is made right there.", "Each field takes only one column."],
  ["Wrong numbers and rows repeated in the file are left out.", "“Already in CRM” is matched by mobile number.", "Not sure? Keep “Skip them”. Nothing in the CRM changes."],
  ["You can assign later from All Leads too.", "Every lead starts as New and shows in the New tab.", "Made a mistake? Undo the whole import right after."],
  ["Open All Leads to see the new leads on top.", "Use Undo if this was the wrong file."],
];
function SidePanel({ step }: { step: number }) {
  const lf = useLeadCols();
  const batches = useImportBatches();
  const toast = useToast();
  const [making, setMaking] = useState(false);
  return (
    <aside className="im-side">
      <div className="card im-tips">
        <div className="im-side-h"><LightbulbIcon size={15} /> Tips</div>
        <ul>{TIPS[Math.min(step, 4)].map((t) => <li key={t}>{t}</li>)}</ul>
      </div>

      <div className="card">
        <div className="im-side-h"><ListChecksIcon size={15} /> Saved with every lead</div>
        <div className="im-fields">
          {["Name", "Mobile", "Email", "Pincode", "State"].map((f) => <span key={f} className="im-fchip">{f}{f === "Mobile" && <b>*</b>}</span>)}
          {lf.custom.map((f) => <span key={f.id} className="im-fchip own">{f.label}</span>)}
        </div>
        {making
          ? <div className="mt8"><NewFieldForm onCancel={() => setMaking(false)} onCreate={(f) => { setMaking(false); toast({ title: `Field “${f.label}” made`, sub: "Pick it when matching columns" }); }} /></div>
          : <button className="nf-add mt8" onClick={() => setMaking(true)}><PlusIcon size={14} /> Make a new field</button>}
        <div className="xs muted mt8"><span className="im-fchip own" style={{ padding: "0 6px" }}>blue</span> = your own fields</div>
      </div>

      <div className="card">
        <div className="im-side-h"><HistoryIcon size={15} /> Recent imports</div>
        {batches.length === 0 ? <div className="small muted">Nothing imported yet.</div> : batches.slice(0, 5).map((b) => (
          <div key={b.id} className="im-batch">
            <FileSpreadsheetIcon size={16} color="var(--green)" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <b className="small im-samples" style={{ display: "block" }}>{b.file}</b>
              <span className="xs muted">{b.count} leads · {b.when}</span>
            </div>
            <button className="link xs" style={{ color: "var(--red)" }} onClick={() => { removeImportedLeads(b.ids); toast({ title: "Import undone", sub: `${b.count} leads removed` }); }}>Undo</button>
          </div>
        ))}
      </div>
    </aside>
  );
}