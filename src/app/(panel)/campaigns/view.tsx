"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Page } from "@/components/shell";
import { Badge, Card, Note, StatusDot } from "@/components/ui";
import { Chips, Modal, ToggleRow, useToast } from "@/components/interactive";
import { CAMPAIGNS, META_ONLY_CAMPAIGNS, STATUSES, type Campaign } from "@/lib/data";
import { CheckIcon, ChevronDownIcon, EyeIcon, InfinityIcon, PlusIcon, RefreshCwIcon, SearchIcon } from "lucide-react";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";

const META = "#0866ff";

const PIcon = ({ p }: { p: "fb" | "ig" }) => (
  <span className="avatar sm" style={{ width: 16, height: 16, fontSize: 9, color: "#fff", background: p === "fb" ? META : "linear-gradient(45deg,#f58529,#dd2a7b,#8134af)" }}>{p === "fb" ? "f" : "◎"}</span>
);

export function CampaignsView() {
  const toast = useToast();
  const cols = STATUSES.filter((s) => s.column && s.active);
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

  const shown = rows.filter((r) => r.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <Page title="Campaigns">
      <div className="row">
        <div className="muted">Every campaign of this company with leads in each of its call statuses.</div>
        <span className="ml-auto" /><SearchBox value={q} onChange={setQ} placeholder="Search campaigns" width={260} />
        <button className="btn">Branch: All <ChevronDownIcon size={14} /></button>
        <button className="btn" style={{ background: META, color: "#fff", borderColor: META }} onClick={openFetch}><InfinityIcon size={14} /> Fetch from Meta</button>
        <button className="btn primary" onClick={openAdd}><PlusIcon size={14} /> New campaign</button>
      </div>
      <div className="xs muted" style={{ marginTop: -6 }}>Meta campaigns last synced {synced} · <button className="link xs" onClick={() => { setSynced("just now"); toast({ title: "Synced with Meta Ads Manager", sub: "Status & leads updated" }); }}><RefreshCwIcon size={14} /> Sync now</button></div>

      <div className="card flush tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Campaign</th>
              {cols.map((s) => <th key={s.id}><span className="row nowrap" style={{ gap: 5 }}><StatusDot color={s.color} />{s.name}{s.isNew && <Badge tone="green">NEW</Badge>}</span></th>)}
              <th>Total</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.id}>
                <td style={{ maxWidth: 220 }}>
                  <b>{c.name}</b>
                  <div className="row nowrap xs muted" style={{ gap: 4, marginTop: 3 }}>
                    {c.meta ? (
                      <>{c.meta.on.map((p) => <PIcon key={p} p={p} />)}<span>Meta ·</span><Badge tone={c.meta.status === "Active" ? "green" : c.meta.status === "Paused" ? "amber" : "gray"}>{c.meta.status}</Badge></>
                    ) : <Badge tone="gray">Manual</Badge>}
                  </div>
                </td>
                {cols.map((s) => (
                  <td key={s.id}>
                    {c.counts[s.id] ? <Link href={`/campaigns/${c.id}?status=${s.id}`} className="b" style={{ color: s.color, textDecoration: "underline" }}>{c.counts[s.id].toLocaleString("en-IN")}</Link> : <span className="faint">0</span>}
                  </td>
                ))}
                <td><Badge tone="blue">{c.total.toLocaleString("en-IN")}</Badge></td>
                <td>
                  <div className="row nowrap">
                    <Link href={`/campaigns/${c.id}`} className="btn primary sm"><EyeIcon size={14} /> View</Link>
                    {!c.meta && <button className="btn sm" title="Link to a Meta campaign" onClick={() => setLinkRow(c)}><InfinityIcon size={14} /> Link</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid g2">
        <Card title="Two ways to add a campaign">
          <ul className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
            <li><b style={{ color: META }}><InfinityIcon size={14} /> Fetch from Meta</b>: pulls campaigns from your Ads Manager. Leads and status stay in sync.</li>
            <li><b><PlusIcon size={14} /> New campaign</b>: create one yourself (walk-in drive, old data, an offline event). Fill it by import or + Add Lead.</li>
            <li>A manual campaign can be <b>linked to Meta later</b> with ∞ Link, and its Meta leads are added to it.</li>
            <li>Meta leads go to the right campaign automatically using the lead&apos;s <code>campaign_id</code>.</li>
          </ul>
        </Card>
        <Card title="Status columns are dynamic">
          <ul className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
            <li>Columns are built from <Link href="/setup/statuses" className="b blue">Settings → Call Statuses</Link>, in the same order and colour.</li>
            <li>Click any number to open that campaign filtered by that status.</li>
            <li>A status switched off is hidden from the table; its old leads still show in &quot;All&quot;.</li>
          </ul>
        </Card>
      </div>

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
