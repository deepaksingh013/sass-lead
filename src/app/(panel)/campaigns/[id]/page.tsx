import { redirect } from "next/navigation";
import { campaignById, campaignLeadsHref } from "@/lib/data";
import CampaignLeads from "./view";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ open?: string; status?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  // a campaign opens in All Leads with its filter on; only the popup demos (?open=) still use this page
  if (!sp.open) redirect(campaignLeadsHref(campaignById(id).name, sp.status));
  return <CampaignLeads campaignId={campaignById(id).id} open={sp.open} status={sp.status} />;
}
