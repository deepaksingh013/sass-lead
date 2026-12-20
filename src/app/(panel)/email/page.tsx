import { EmailView } from "./view";

export default async function Page({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const sp = await searchParams;
  return <EmailView composeTo={sp.to ?? null} />;
}
