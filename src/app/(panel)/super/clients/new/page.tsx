import { ClientForm } from "./form";

export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const sp = await searchParams;
  return <ClientForm editId={sp.edit} />;
}
