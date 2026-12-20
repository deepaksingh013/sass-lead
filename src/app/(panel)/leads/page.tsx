import AllLeads from "./view";

export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const { open } = await searchParams;
  return <AllLeads open={open} />;
}
