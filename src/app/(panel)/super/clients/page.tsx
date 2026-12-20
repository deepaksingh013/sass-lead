import { ClientsView } from "./view";

export default async function Page({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const sp = await searchParams;
  return <ClientsView startOpen={sp.new === "1"} />;
}
