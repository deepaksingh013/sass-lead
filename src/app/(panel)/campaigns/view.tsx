"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Note, StatusDot } from "@/components/ui";
import { Chips, Modal, ToggleRow, useToast } from "@/components/interactive";
import { CAMPAIGNS, META_ONLY_CAMPAIGNS, type Campaign } from "@/lib/data";
import { useStatusConfig } from "@/lib/status-config";
import { CheckIcon, CircleDotIcon, EyeIcon, InfinityIcon, LayersIcon, LayoutGridIcon, ListIcon, PauseIcon, PhoneOffIcon, PlayIcon, PlusIcon, RefreshCwIcon, StarIcon, TrophyIcon, UploadIcon, UsersIcon } from "lucide-react";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";

const META = "#0866ff";

const PIcon = ({ p }: { p: "fb" | "ig" }) => (
  <span className="avatar sm" style={{ width: 16, height: 16, fontSize: 9, color: "#fff", background: p === "fb" ? META : "linear-gradient(45deg,#f58529,#dd2a7b,#8134af)" }}>{p === "fb" ? "f" : "◎"}</span>
);

export function CampaignsView() {
  const toast = useToast();
  const { statuses } = useStatusConfig();
  const cols = statuses.filter((s) => s.active);
  const [rows, setRows] = useState<Campaign[]>(CAMPAIGNS);
  const [q, setQ] = useState("");
  const [synced, setSynced] = useState("4 min ago");

  // fetch from Meta
  const [fetchOpen, setFetchOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pick, setPick] = useState<string[]>([]);

  // manual add / link
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<string | string[]>("Manual (no ads)");
  const [linkTo, setLinkTo] = useState("");
  const [linkRow, setLinkRow] = useState<Campaign | null>(null);

  const linkedIds = rows.map((r) => r.meta?.campaignId).filter(Boolean);
  const metaList = [...CAMPAIGNS.filter((c) => c.meta), ...META_ONLY_CAMPAIGNS];
  const unlinked = META_ONLY_CAMPAIGNS.filter((c) => !linkedIds.includes(c.meta!.campaignId) && c.meta!.objective === "Leads");

  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => { setLoading(false); setPick(unlinked.filter((c) => c.meta!.status === "Active").map((c) => c.id)); }, 1200);
    return () => clearTimeout(t);
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const openFetch = () => { setFetchOpen(true); setLoading(true); };
  const doFetch = () => {
    const add = META_ONLY_CAMPAIGNS.filter((c) => pick.includes(c.id));
    setRows([...rows, ...add]);
    setFetchOpen(false);
    setSynced("just now");
    toast({ title: `${add.length} Meta campaign${add.length === 1 ? "" : "s"} added`, sub: `${add.reduce((a, c) => a + c.total, 0).toLocaleString("en-IN")} leads imported as New`, actions: [{ label: "Undo", light: true, onClick: () => setRows(rows) }] });
  };

  const openAdd = () => { setName(""); setKind("Manual (no ads)"); setLinkTo(unlinked[0]?.id ?? ""); setAddOpen(true); };
  const doAdd = () => {
    const meta = kind === "Link to a Meta campaign" ? META_ONLY_CAMPAIGNS.find((c) => c.id === linkTo) : undefined;
    const c: Campaign = meta ? { ...meta, name: name.trim() || meta.name } : { id: `manual-${Date.now()}`, name: name.trim(), counts: {}, total: 0 };
    setRows([...rows, c]);
    setAddOpen(false);
    toast({ title: `Campaign “${c.name}” created`, sub: meta ? `Linked to Meta · ${meta.total.toLocaleString("en-IN")} leads pulled in` : "Add leads by import, + Add Lead, or link it to Meta later" });
  };

  const doLink = (target: string) => {
    if (!linkRow) return;
    const meta = META_ONLY_CAMPAIGNS.find((c) => c.id === target)!;
    setRows(rows.map((r) => (r.id === linkRow.id ? { ...r, meta: meta.meta, counts: { ...r.counts, new: (r.counts.new ?? 0) + meta.total }, total: r.total + meta.total } : r)));
    toast({ title: `“${linkRow.name}” linked to Meta`, sub: `${meta.name} · ${meta.total.toLocaleString("en-IN")} leads added as New` });
    setLinkRow(null);
  };

  // ---------- list: filters, sort, view ----------
  const [show, setShow] = useState("all");
  const [sort, setSort] = useState("leads");
  const [branch, setBranch] = useState("any");
  const [layout, setLayout] = useState<"cards" | "table">("cards");
  const [paused, setPaused] = useState<Record<string, boolean>>({});
  const stateOf = (c: Campaign) => (paused[c.id] != null ? (paused[c.id] ? "Paused" : "Active") : c.meta ? c.meta.status : c.total ? "Active" : "Empty");
  const won = (c: Campaign) => cols.filter((s) => s.type === "Closed – won").reduce((a, s) => a + (c.counts[s.id] ?? 0), 0) || (c.counts.interested ?? 0);
  const conv = (c: Campaign) => (c.total ? (won(c) / c.total) * 100 : 0);
  const reached = (c: Campaign) => (c.total ? ((c.total - (c.counts.new ?? 0) - (c.counts.notconnected ?? 0)) / c.total) * 100 : 0);
  const today = (c: Campaign) => (stateOf(c) === "Active" ? Math.round(c.total / 140) : 0);
  const rank = [...rows].filter((r) => r.total).sort((a, b) => conv(b) - conv(a));
  const best = rank[0];

  const shown = rows
    .filter((r) => r.name.toLowerCase().includes(q.toLowerCase()))
    .filter((r) => show === "all" || (show === "meta" ? !!r.meta : show === "manual" ? !r.meta : stateOf(r).toLowerCase() === show))
    .filter((r) => branch === "any" || (branch === "Thane" ? r.id.includes("green") : branch === "Pune – Baner" ? r.id.startsWith("manual") || r.id.startsWith("old") : !r.id.includes("green")))
    .sort((a, b) => (sort === "leads" ? b.total - a.total : sort === "conv" ? conv(b) - conv(a) : sort === "new" ? (b.counts.new ?? 0) - (a.counts.new ?? 0) : a.name.localeCompare(b.name)));
  const count = (k: string) => rows.filter((r) => k === "all" || (k === "meta" ? !!r.meta : k === "manual" ? !r.meta : stateOf(r).toLowerCase() === k)).length;
  const sumAll = rows.reduce((a, r) => a + r.total, 0);
  const sumNew = rows.reduce((a, r) => a + (r.counts.new ?? 0), 0);
  const sumWon = rows.reduce((a, r) => a + won(r), 0);
  const sumToday = rows.reduce((a, r) => a + today(r), 0);
  const inr = (n: number) => n.toLocaleString("en-IN");
  const togglePause = (c: Campaign) => {
    const next = stateOf(c) !== "Paused";
    setPaused({ ...paused, [c.id]: next });
    toast({ title: `“${c.name}” ${next ? "paused" : "running again"}`, sub: next ? "New leads stop coming in; old leads stay" : "New leads will come in again" });
  };

  const StackBar = ({ c, h = 8 }: { c: Campaign; h?: number }) => (
    <div className="cp-stack" style={{ height: h }}>
      {c.total ? cols.map((s) => (c.counts[s.id] ? <Link key={s.id} href={`/campaigns/${c.id}?status=${s.id}`} title={`${s.name}: ${inr(c.counts[s.id])}`} style={{ width: `${(c.counts[s.id] / c.total) * 100}%`, background: s.color }} /> : null)) : <span className="cp-stack-empty" />}
    </div>
  );
  const Source = ({ c }: { c: Campaign }) => (
    <span className="row nowrap xs muted" style={{ gap: 4 }}>
      {c.meta ? <>{c.meta.on.map((p) => <PIcon key={p} p={p} />)}<span>Meta ads</span></> : <><span className="cp-manual">M</span><span>Made by you</span></>}
    </span>
  );
  const StateBadge = ({ c }: { c: Campaign }) => { const st = stateOf(c); return <Badge tone={st === "Active" ? "green" : st === "Paused" ? "amber" : "gray"}>{st === "Active" ? "● Running" : st === "Empty" ? "No leads yet" : st}</Badge>; };

  return (
    <Page title="Campaigns" actions={<>
      <button className="btn sm" style={{ background: META, color: "#fff", borderColor: META }} onClick={openFetch}><InfinityIcon size={14} /> Fetch from Meta</button>
      <button className="btn primary sm" onClick={openAdd}><PlusIcon size={14} /> New campaign</button>
    </>}>
      {/* summary */}
      <div className="cp-sum">
        <div className="cp-sum-t"><LayersIcon size={16} /><b>{rows.length}</b><span>Campaigns · {count("active")} on</span></div>
        <div className="cp-sum-t"><UsersIcon size={16} /><b>{inr(sumAll)}</b><span>Total leads</span></div>
        <div className="cp-sum-t" style={{ ["--c" as string]: "#2563eb" }}><CircleDotIcon size={16} /><b>{inr(sumToday)}</b><span>New leads today</span></div>
        <div className="cp-sum-t" style={{ ["--c" as string]: "#dc2626" }}><PhoneOffIcon size={16} /><b>{inr(sumNew)}</b><span>Not called yet</span></div>
        <div className="cp-sum-t" style={{ ["--c" as string]: "#16a34a" }}><TrophyIcon size={16} /><b>{sumAll ? ((sumWon / sumAll) * 100).toFixed(1) : 0}%</b><span>Interested / won</span></div>
        {best && <Link href={`/campaigns/${best.id}`} className="cp-sum-t cp-best"><StarIcon size={16} /><b className="cp-best-n">{best.name}</b><span>Best campaign · {conv(best).toFixed(1)}% interested</span></Link>}
      </div>

      {/* toolbar */}
      <div className="card lv-toolbar">
        <div className="lv-filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search campaigns" width={220} />
          <div className="cp-seg">
            {[["all", "All"], ["active", "Running"], ["paused", "Paused"], ["meta", "Meta ads"], ["manual", "Made by you"]].map(([k, l]) => (
              <button key={k} className={show === k ? "on" : ""} onClick={() => setShow(k)}>{l} <span>{count(k)}</span></button>
            ))}
          </div>
          <Select label="Branch" value={branch} onChange={setBranch} options={[{ value: "any", label: "All" }, ...["Mumbai – Andheri", "Thane", "Pune – Baner"].map((b) => ({ value: b, label: b }))]} />
          <Select label="Sort" value={sort} onChange={setSort} options={[{ value: "leads", label: "Most leads" }, { value: "conv", label: "Best result" }, { value: "new", label: "Most not called" }, { value: "name", label: "Name A–Z" }]} />
          <span className="lv-tools">
            <span className="cp-view">
              <button className={layout === "cards" ? "on" : ""} title="Cards" aria-label="Cards" onClick={() => setLayout("cards")}><LayoutGridIcon size={15} /></button>
              <button className={layout === "table" ? "on" : ""} title="Table" aria-label="Table" onClick={() => setLayout("table")}><ListIcon size={15} /></button>
            </span>
          </span>
        </div>
        <div className="xs muted cp-sync">
          <InfinityIcon size={13} style={{ color: META }} /> Meta synced {synced} ·
          <button className="link xs" onClick={() => { setSynced("just now"); toast({ title: "Synced with Meta Ads Manager", sub: "Status & leads updated" }); }}><RefreshCwIcon size={12} /> Sync now</button>
          <span className="ml-auto">Colours = your call statuses · click a colour to open those leads</span>
        </div>
      </div>

      {shown.length === 0 && <div className="card small muted" style={{ textAlign: "center", padding: 30 }}>No campaign matches. <button className="link" onClick={() => { setQ(""); setShow("all"); setBranch("any"); }}>Clear filters</button></div>}

      {layout === "cards" ? (
        <div className="cp-grid">
          {shown.map((c) => (
            <div key={c.id} className={`card cp-card ${stateOf(c) === "Paused" ? "paused" : ""}`}>
              <div className="cp-head">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Link href={`/campaigns/${c.id}`} className="cp-name">{c.name}</Link>
                  <div className="row nowrap" style={{ gap: 8, marginTop: 4 }}><Source c={c} /><StateBadge c={c} />{best?.id === c.id && <Badge tone="violet">★ Best</Badge>}</div>
                </div>
                <div className="cp-total"><b>{inr(c.total)}</b><span>leads</span></div>
              </div>

              <StackBar c={c} h={10} />

              <div className="cp-stats">
                <div><b className={c.counts.new ? "red" : ""}>{inr(c.counts.new ?? 0)}</b><span>Not called</span></div>
                <div><b>{Math.round(reached(c))}%</b><span>Spoke to</span></div>
                <div><b className="green">{conv(c).toFixed(1)}%</b><span>Interested</span></div>
                <div><b>{inr(today(c))}</b><span>Today</span></div>
              </div>

              <div className="cp-chips">
                {cols.filter((s) => c.counts[s.id]).slice(0, 5).map((s) => (
                  <Link key={s.id} href={`/campaigns/${c.id}?status=${s.id}`} className="cp-chip" style={{ ["--c" as string]: s.color }}><i />{s.name} <b>{inr(c.counts[s.id])}</b></Link>
                ))}
                {!c.total && <span className="xs muted">Add leads with Import or + Add lead{!c.meta ? ", or link it to Meta" : ""}.</span>}
              </div>

              <div className="cp-foot">
                <Link href={`/campaigns/${c.id}`} className="btn primary sm"><EyeIcon size={14} /> Open leads</Link>
                {!c.total && <Link href="/import" className="btn sm"><UploadIcon size={14} /> Import</Link>}
                {!c.meta && <button className="btn sm" onClick={() => setLinkRow(c)}><InfinityIcon size={14} /> Link to Meta</button>}
                {c.total > 0 && <button className="btn sm ml-auto" onClick={() => togglePause(c)}>{stateOf(c) === "Paused" ? <><PlayIcon size={13} /> Resume</> : <><PauseIcon size={13} /> Pause</>}</button>}
              </div>
            </div>
          ))}
          <button className="cp-card cp-add" onClick={openAdd}><PlusIcon size={20} /><b>New campaign</b><span className="xs muted">Walk-in drive, old data, an event…</span></button>
        </div>
      ) : (
        <div className="card flush tbl-wrap">
          <table className="tbl cp-tbl">
            <thead>
              <tr>
                <th>Campaign</th>
                <th style={{ minWidth: 160 }}>Leads by status</th>
                {cols.map((s) => <th key={s.id}><span className="row nowrap" style={{ gap: 5 }}><StatusDot color={s.color} />{s.name}</span></th>)}
                <th>Total</th><th>Interested</th><th />
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.id}>
                  <td style={{ maxWidth: 230 }}><Link href={`/campaigns/${c.id}`} className="b lv-namebtn">{c.name}</Link><div className="row nowrap" style={{ gap: 6, marginTop: 3 }}><Source c={c} /><StateBadge c={c} /></div></td>
                  <td><StackBar c={c} /></td>
                  {cols.map((s) => (
                    <td key={s.id}>{c.counts[s.id] ? <Link href={`/campaigns/${c.id}?status=${s.id}`} className="b cp-num" style={{ color: s.color }}>{inr(c.counts[s.id])}</Link> : <span className="faint">0</span>}</td>
                  ))}
                  <td><b>{inr(c.total)}</b></td>
                  <td><b className="green">{conv(c).toFixed(1)}%</b></td>
                  <td><div className="row nowrap" style={{ gap: 6 }}>
                    <Link href={`/campaigns/${c.id}`} className="btn primary sm"><EyeIcon size={14} /> Open</Link>
                    {!c.meta && <button className="btn sm" title="Link to a Meta campaign" onClick={() => setLinkRow(c)}><InfinityIcon size={14} /> Link</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Fetch from Meta */}
      <Modal open={fetchOpen} onClose={() => setFetchOpen(false)} size="lg"
        title={<span className="row" style={{ gap: 8 }}><b style={{ color: META }}><InfinityIcon size={14} /> Meta</b> Fetch campaigns from Ads Manager</span>}
        sub="Business portfolio: Acme Realty Group · Ad account act_2291…"
        footer={loading ? undefined : <><span className="xs muted">{pick.length} selected</span><button className="btn ml-auto" onClick={() => setFetchOpen(false)}>Cancel</button><button className="btn" style={{ background: META, color: "#fff", borderColor: META }} disabled={!pick.length} onClick={doFetch}>Add {pick.length} campaign{pick.length === 1 ? "" : "s"}</button></>}>
        {loading ? (
          <div className="col" style={{ alignItems: "center", gap: 12, padding: "40px 0" }}>
            <div style={{ width: 34, height: 34, border: "3px solid #dbeafe", borderTopColor: META, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
            <div className="small">Fetching campaigns from Meta Ads Manager…</div>
          </div>
        ) : (
          <>
            <table className="tbl">
              <thead><tr><th /><th>Meta campaign</th><th>Objective</th><th>Status</th><th>Leads</th><th>In CRM</th></tr></thead>
              <tbody>{metaList.map((c) => {
                const linked = rows.some((r) => r.meta?.campaignId === c.meta!.campaignId);
                const noLeads = c.meta!.objective !== "Leads";
                const disabled = linked || noLeads;
                return (
                  <tr key={c.id} className={pick.includes(c.id) ? "sel" : ""} style={{ opacity: disabled ? 0.55 : 1, cursor: disabled ? "default" : "pointer" }} onClick={() => !disabled && setPick(pick.includes(c.id) ? pick.filter((x) => x !== c.id) : [...pick, c.id])}>
                    <td><input type="checkbox" className="cb" disabled={disabled} checked={linked || pick.includes(c.id)} readOnly /></td>
                    <td><div className="row nowrap" style={{ gap: 4 }}>{c.meta!.on.map((p) => <PIcon key={p} p={p} />)}<b>{c.name}</b></div><div className="sub mono">ID {c.meta!.campaignId}</div></td>
                    <td>{c.meta!.objective}</td>
                    <td><Badge tone={c.meta!.status === "Active" ? "green" : c.meta!.status === "Paused" ? "amber" : "gray"}>{c.meta!.status}</Badge></td>
                    <td>{c.meta!.metaLeads ? c.meta!.metaLeads.toLocaleString("en-IN") : "—"}</td>
                    <td>{linked ? <Badge tone="blue"><CheckIcon size={14} /> Linked</Badge> : noLeads ? <span className="xs muted">No lead form</span> : <span className="xs muted">New</span>}</td>
                  </tr>
                );
              })}</tbody>
            </table>
            <div className="grid g2 mt12">
              <div>
                <ToggleRow on sub="When you start a new lead campaign in Ads Manager, it appears here by itself">Auto-add new Meta campaigns</ToggleRow>
                <ToggleRow on sub="Campaign status and leads updated every night">Sync status daily</ToggleRow>
              </div>
              <Note tone="blue">Only <b>Leads</b> objective campaigns bring leads. Meta keeps leads for 90 days, so “Diwali Campaign 2026” brings 1,406 of its 2,310.</Note>
            </div>
          </>
        )}
      </Modal>

      {/* Manual add */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New campaign" sub="Create a campaign yourself"
        footer={<><button className="btn" onClick={() => setAddOpen(false)}>Cancel</button><button className="btn primary" disabled={kind === "Manual (no ads)" ? !name.trim() : !linkTo} onClick={doAdd}>Create campaign</button></>}>
        <div className="col" style={{ gap: 12 }}>
          <div className="field"><label>Campaign name</label><input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === "Manual (no ads)" ? "e.g. Walk-in drive – Jan" : "Leave empty to use the Meta name"} /></div>
          <div className="field"><label>Where do leads come from?</label><Chips options={["Manual (no ads)", "Link to a Meta campaign"]} value={kind} onChange={setKind} /></div>
          {kind === "Link to a Meta campaign" && (
            unlinked.length ? (
              <div className="field"><label>Meta campaign</label>
                <Select options={[...unlinked.map((c) => ({ value: String(c.id), label: `${c.name} · ${c.meta!.status} · ${c.total.toLocaleString("en-IN")} leads` }))]} value={linkTo} onChange={(v) => setLinkTo(v)} />
              </div>
            ) : <Note>All Meta lead campaigns are already linked.</Note>
          )}
          <div className="grid g2">
            <div className="field"><label>Project</label><Select options={["Skyline Heights", "Green Park", "Other"]} /></div>
            <div className="field"><label>Branch</label><Select options={["Mumbai \u2013 Andheri", "Thane", "Pune \u2013 Baner"]} /></div>
          </div>
          <div className="grid g2">
            <div className="field"><label>Assign new leads to</label><Select options={["Team Amit V. \u00b7 round robin", "Team Neha J.", "Leave unassigned"]} /></div>
            <div className="field"><label>Default status</label><Select options={["New", "Pending"]} /></div>
          </div>
          {kind === "Manual (no ads)" && <div className="xs muted">After creating: add leads with Import (CSV/Excel) or + Add Lead. You can link it to Meta later.</div>}
        </div>
      </Modal>

      {/* Link manual → Meta */}
      <Modal open={!!linkRow} onClose={() => setLinkRow(null)} size="sm" title={`Link “${linkRow?.name}” to Meta`} sub="Leads from the Meta campaign will be added to this campaign"
        footer={<button className="btn" onClick={() => setLinkRow(null)}>Cancel</button>}>
        {unlinked.length ? unlinked.map((c) => (
          <div key={c.id} className="list-row">
            <div className="row nowrap" style={{ gap: 4, flex: 1 }}>{c.meta!.on.map((p) => <PIcon key={p} p={p} />)}<div><b className="small">{c.name}</b><div className="xs muted">{c.meta!.status} · {c.total.toLocaleString("en-IN")} leads</div></div></div>
            <button className="btn sm" style={{ background: META, color: "#fff", borderColor: META }} onClick={() => doLink(c.id)}>Link</button>
          </div>
        )) : <Note>All Meta lead campaigns are already linked.</Note>}
      </Modal>
    </Page>
  );
}
