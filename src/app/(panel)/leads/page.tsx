import AllLeads from "./view";

export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string; status?: string }> }) {
  const { open, status } = await searchParams;
  return <AllLeads open={open} status={status} />;
}
