"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlarmClockIcon, CalendarCheckIcon, CalendarClockIcon, CalendarDaysIcon, CalendarIcon, CheckCircle2Icon, ChevronDownIcon, SunIcon } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons";
import { Page, useUser } from "@/components/shell";
import { Menu, useToast } from "@/components/interactive";
import { SearchBox } from "@/components/search";
import { Select } from "@/components/select";
import { StatusPill } from "@/components/status-fields";
import { UpdateLeadModal } from "@/components/update-lead-modal";
import { useLeadView } from "@/components/lead-view";
import { ALL_LEADS, CAMPAIGNS, SAMPLE_LEADS, type Lead } from "@/lib/data";
import { followUpAt, lateText, remarkOf, type FollowUp } from "@/lib/lead-meta";
import { useImportedLeads } from "@/lib/imported-leads";
import { followUps, setFollowUp, useFollowUps } from "@/lib/follow-ups";
import { useStatusConfig } from "@/lib/status-config";
import { Truncate } from "@/components/truncate";
import { Pagination } from "@/components/pagination";

type Bucket = "overdue" | "today" | "tomorrow" | "week" | "later";
const BUCKETS: { id: Bucket; label: string; hint: string; color: string; icon: typeof SunIcon }[] = [
  { id: "overdue", label: "Overdue", hint: "missed, call first", color: "#dc2626", icon: AlarmClockIcon },
  { id: "today", label: "Today", hint: "still to call today", color: "#2563eb", icon: SunIcon },
  { id: "tomorrow", label: "Tomorrow", hint: "plan ahead", color: "#7c3aed", icon: CalendarIcon },
  { id: "week", label: "This week", hint: "next 7 days", color: "#0d9488", icon: CalendarDaysIcon },
  { id: "later", label: "Later", hint: "after this week", color: "#64748b", icon: CalendarClockIcon },
];
const bucketOf = (f: FollowUp): Bucket => (f.overdue ? "overdue" : f.today ? "today" : f.tomorrow ? "tomorrow" : f.day <= 27 ? "week" : "later");

export default function FollowUps() {
  const user = useUser();
  const isAgent = user?.role === "agent";
  const toast = useToast();
  const { statuses } = useStatusConfig();
  const { view } = useLeadView();
  const [bucket, setBucket] = useState<Bucket>("today");
  // open a bucket from a link, e.g. /follow-ups?b=tomorrow (from the dashboard)
  useEffect(() => { const b = new URLSearchParams(window.location.search).get("b"); if (b && BUCKETS.some((x) => x.id === b)) setBucket(b as Bucket); }, []);
  const [q, setQ] = useState("");
  const [owner, setOwner] = useState("Anyone");
  const [status, setStatus] = useState("any");
  const [campaign, setCampaign] = useState("All");
  const imported = useImportedLeads();
  const next = useFollowUps();
  const [done, setDone] = useState<string[]>([]);
  const [updating, setUpdating] = useState<Lead | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  // every lead with a follow-up (agents: only their own)
  const all = useMemo(() => [...imported, ...ALL_LEADS, ...SAMPLE_LEADS]
    .filter((l) => next[l.id] && (!isAgent || l.owner === user?.name))
    .map((l) => ({ lead: l, f: next[l.id] })), [imported, next, isAgent, user?.name]); // eslint-disable-line react-hooks/exhaustive-deps
  const counts = Object.fromEntries(BUCKETS.map((b) => [b.id, all.filter((x) => bucketOf(x.f) === b.id).length])) as Record<Bucket, number>;
  const owners = [...new Set(all.map((x) => x.lead.owner).filter(Boolean))] as string[];

  const rows = all
    .filter(({ lead: l, f }) => bucketOf(f) === bucket
      && (owner === "Anyone" || (owner === "Unassigned" ? !l.owner : l.owner === owner))
      && (status === "any" || l.status === status)
      && (campaign === "All" || l.campaign.includes(campaign))
      && (l.name + l.mobile).toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, "")))
    .sort((a, b) => a.f.ts - b.f.ts);
  const filtered = q || owner !== "Anyone" || status !== "any" || campaign !== "All";
  useEffect(() => { setPage(0); }, [bucket, q, owner, status, campaign]);
  const paged = rows.slice(page * pageSize, (page + 1) * pageSize);

  const reschedule = (l: Lead, f: FollowUp, label: string) => { setFollowUp(l.id, f); toast({ title: `${l.name} moved to ${f.when}`, sub: label }); };

  return (
    <Page title="Follow-ups" crumb="Acme Realty / Leads / Follow-ups">
      {/* buckets */}
      <div className="fu-buckets">
        {BUCKETS.map((b) => (
          <button key={b.id} className={`fu-bucket ${bucket === b.id ? "on" : ""}`} style={{ ["--c" as string]: b.color }} onClick={() => setBucket(b.id)}>
            <span className="fu-bucket-ico"><b.icon size={18} /></span>
            <span><span className="fu-bucket-n">{counts[b.id]}</span><span className="fu-bucket-l">{b.label}</span></span>
            <span className="fu-bucket-h">{b.hint}</span>
          </button>
        ))}
      </div>

      {/* filters */}
      <div className="card lv-toolbar">
        <div className="lv-filters">
          <SearchBox value={q} onChange={setQ} placeholder="Search name or phone" />
          {!isAgent && <Select label="Assigned" value={owner} onChange={setOwner} options={["Anyone", "Unassigned", ...owners]} />}
          <Select label="Status" value={status} onChange={setStatus} options={[{ value: "any", label: "Any" }, ...statuses.filter((s) => s.active).map((s) => ({ value: s.id, label: s.name, dot: s.color }))]} />
          <Select label="Campaign" value={campaign} onChange={setCampaign} options={["All", ...CAMPAIGNS.map((c) => c.name)]} />
          {filtered && <button className="link small" onClick={() => { setQ(""); setOwner("Anyone"); setStatus("any"); setCampaign("All"); }}>Clear</button>}
          {done.length > 0 && <span className="fu-done ml-auto"><CheckCircle2Icon size={14} /> {done.length} done today</span>}
        </div>
      </div>

      {/* list */}
      <div className="card flush list-fill">
        {rows.length === 0 ? (
          <div className="col" style={{ alignItems: "center", padding: "46px 20px", gap: 8 }}>
            <CalendarCheckIcon size={34} color="#cbd5e1" />
            <b>{filtered ? "No follow-ups match" : bucket === "overdue" ? "Nothing overdue. Great job!" : "No follow-ups here"}</b>
            <div className="small muted">{filtered ? "Try clearing the filters." : "To add one: All Leads → “Add follow-up” in the Next follow-up column."}</div>
          </div>
        ) : (
          <div className="tbl-wrap tbl-scroll">
            <table className="tbl fu-table">
              <thead><tr><th className="lv-sn">#</th><th style={{ width: 150 }}>When</th><th>Lead</th><th>Status</th><th>Last note</th>{!isAgent && <th>Assigned to</th>}<th style={{ textAlign: "right" }}>Actions</th></tr></thead>
              <tbody>
                {paged.map(({ lead: l, f }, i) => (
                  <tr key={l.id}>
                    <td className="lv-sn">{page * pageSize + i + 1}</td>
                    <td>
                      <span className={`fu-when ${f.overdue ? "late" : f.today ? "today" : ""}`}>{f.when.split(", ")[1]}</span>
                      <div className="xs muted">{f.overdue ? `${lateText(f.lateHrs)} late · ${f.when.split(", ")[0]}` : f.when.split(", ")[0]}</div>
                    </td>
                    <td><button className="b lv-namebtn" onClick={() => view(l)}>{l.name}</button><div className="xs muted">+91 {l.mobile}</div></td>
                    <td><StatusPill id={l.status} /></td>
                    <td className="small"><Truncate text={remarkOf(l)} max={260} /></td>
                    {!isAgent && <td className="small">{l.owner ?? <span className="faint">Unassigned</span>}</td>}
                    <td>
                      <div className="row nowrap" style={{ gap: 6, justifyContent: "flex-end" }}>
                        <Link className="lv-icon wa" title="WhatsApp" aria-label="WhatsApp" href="/whatsapp"><WhatsAppIcon size={16} /></Link>
                        <Menu trigger={<button className="lv-more-btn">Move <ChevronDownIcon size={13} /></button>} header={<b className="small">Move follow-up</b>}
                          items={[
                            { label: "In 1 hour", onClick: () => reschedule(l, followUpAt(20, 16), "Customer busy") },
                            { label: "This evening, 6 PM", onClick: () => reschedule(l, followUpAt(20, 18), "Asked to call in the evening") },
                            { label: "Tomorrow, 11 AM", onClick: () => reschedule(l, followUpAt(21, 11), "Moved to tomorrow") },
                            { label: "Next week", onClick: () => reschedule(l, followUpAt(27, 11), "Moved to next week") },
                          ]} />
                        <button className="btn primary sm" onClick={() => setUpdating(l)}>Update</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && <Pagination sticky={false} page={page} pageSize={pageSize} total={rows.length} onPage={setPage} onPageSize={setPageSize} />}
      </div>

      {updating && (
        <UpdateLeadModal lead={updating} campaign={updating.campaign} onClose={() => setUpdating(null)} onSave={() => {
          const after = followUps()[updating.id], same = after && all.find((x) => x.lead.id === updating.id)?.f === after;
          if (!same) setDone([...done, updating.id]);
          toast({ title: `${updating.name} updated`, sub: same ? "Follow-up not changed" : after ? `Next follow-up: ${after.when}` : "Follow-up done" }); setUpdating(null);
        }} />
      )}
    </Page>
  );
}
