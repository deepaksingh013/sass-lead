import { ALL_LEADS, SAMPLE_LEADS } from "@/lib/data";
import LeadDetail from "./view";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lead = [...ALL_LEADS, ...SAMPLE_LEADS].find((l) => l.id === id) ?? ALL_LEADS[0];
  return <LeadDetail id={lead.id} name={lead.name} />;
}
