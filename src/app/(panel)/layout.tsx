import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, findUser } from "@/lib/auth";
import { Shell } from "@/components/shell";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = findUser((await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) redirect("/login");
  return <Shell user={user}>{children}</Shell>;
}
