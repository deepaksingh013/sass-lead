import AllLeads from "./view";

export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string; status?: string; campaign?: string }> }) {
  const { open, status, campaign } = await searchParams;
  return <AllLeads key={`${open}|${status}|${campaign}`} open={open} status={status} campaign={campaign} />;
}
