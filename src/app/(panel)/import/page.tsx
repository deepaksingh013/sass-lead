import { ImportView } from "./view";

export default async function Page({ searchParams }: { searchParams: Promise<{ source?: string }> }) {
  const sp = await searchParams;
  return <ImportView initial={sp.source === "facebook" ? "facebook" : "file"} />;
}
