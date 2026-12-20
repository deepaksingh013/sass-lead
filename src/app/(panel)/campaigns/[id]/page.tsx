import { campaignById } from "@/lib/data";
import CampaignLeads from "./view";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ open?: string; status?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  return <CampaignLeads campaignId={campaignById(id).id} open={sp.open} status={sp.status} />;
}
