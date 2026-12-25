"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Page } from "@/components/shell";
import { StatusBadge } from "@/components/ui";
import { useToast } from "@/components/interactive";
import { UploadRecordingModal } from "@/components/lead-modals";
import { HourglassIcon, NotebookPenIcon, PlayIcon, UploadIcon } from "lucide-react";
import { NoResults, SearchBox, matches } from "@/components/search";
import { Pagination } from "@/components/pagination";

const INIT = [
  { id: "1", name: "Ravi Kulkarni", mobile: "98xxxx4410", status: "interested", last: "Today 04:12 pm", rec: "upload" as string },
  { id: "2", name: "Anita Rao", mobile: "97xxxx8820", status: "callback", last: "Today 03:55 pm", rec: "upload-left" },
  { id: "3", name: "Deepak Singh", mobile: "99xxxx1043", status: "holding", last: "Today 02:30 pm", rec: "done" },
  { id: "4", name: "Kavya N.", mobile: "90xxxx5532", status: "notconnected", last: "Today 01:10 pm", rec: "none" },
  { id: "5", name: "Pooja Shah", mobile: "98xxxx6650", status: "interested", last: "Yesterday", rec: "done" },
  { id: "6", name: "Nikhil Bose", mobile: "81xxxx4012", status: "callback", last: "Yesterday", rec: "done" },
];

export default function MyLeads() {
  const toast = useToast();
  const [rows, setRows] = useState(INIT);
  const [q, setQ] = useState("");
  const shown = rows.filter((r) => matches(q, ...Object.values(r).filter((v) => typeof v === "string") as string[]));
  const [open, setOpen] = useState<(typeof INIT)[number] | null>(INIT[0]);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPage(0), [q]);
  const paged = shown.slice(page * pageSize, (page + 1) * pageSize);
  return (
    <Page title="My Leads" actions={<Link href="/uploads" className="btn sm"><UploadIcon size={14} /> Upload recordings</Link>}>
      <div className="list-tools"><SearchBox value={q} onChange={setQ} placeholder="Search my leads by name, phone or status" /><span className="small muted">Leads that need a recording show “Upload recording”.</span></div>
      <div className="card flush list-fill">
        <div className="tbl-wrap tbl-scroll">
        <table className="tbl">
          <thead><tr><th className="lv-sn">#</th><th>Lead</th><th>Status</th><th>Assigned to</th><th>Last update</th><th>Recording</th><th>Action</th></tr></thead>
          <tbody>
            {shown.length === 0 && <NoResults q={q} onClear={() => setQ("")} colSpan={7} />}
            {paged.map((r, i) => (
              <tr key={r.id}>
                <td className="lv-sn">{page * pageSize + i + 1}</td>
                <td><b>{r.name}</b><div className="sub">{r.mobile}</div></td>
                <td><StatusBadge id={r.status} /></td><td>Sneha Iyer</td><td>{r.last}</td>
                <td>
                  {r.rec === "upload" && <button className="btn soft sm" onClick={() => setOpen(r)}><UploadIcon size={14} /> Upload recording</button>}
                  {r.rec === "upload-left" && <button className="btn sm" style={{ background: "#fef3c7", borderColor: "#fde68a" }} onClick={() => setOpen(r)}><UploadIcon size={14} /> Upload · 1h 40m left</button>}
                  {r.rec === "done" && <span className="row nowrap"><Link href="/calls/c1" className="btn soft xs"><PlayIcon size={14} /> 1</Link><Link href="/calls/c1" className="btn soft xs"><NotebookPenIcon size={14} /> Transcript</Link></span>}
                  {r.rec === "transcribing" && <span className="badge t-violet"><HourglassIcon size={14} /> Transcribing…</span>}
                  {r.rec === "none" && <span className="muted small">Not needed</span>}
                </td>
                <td><Link href={`/leads/ravi-kulkarni`} className="btn primary sm">Update</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        {shown.length > 0 && (
          <Pagination sticky={false} page={page} pageSize={pageSize} total={shown.length} onPage={setPage} onPageSize={setPageSize} />
        )}
      </div>
      {open && (
        <UploadRecordingModal lead={open} onClose={() => setOpen(null)} onSave={() => {
          const id = open.id;
          setRows((rs) => rs.map((r) => (r.id === id ? { ...r, rec: "transcribing" } : r)));
          setOpen(null);
          toast({ title: "Recording saved · transcribing with Sarvam", sub: "Transcript & summary on the lead in ~1 minute" });
          setTimeout(() => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, rec: "done" } : r))), 4000);
        }} />
      )}
    </Page>
  );
}
