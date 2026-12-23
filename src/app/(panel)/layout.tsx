import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, findUser } from "@/lib/auth";
import { IMP_COOKIE, parseImp } from "@/lib/imp-cookie";
import { Shell } from "@/components/shell";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const user = findUser(jar.get(SESSION_COOKIE)?.value);
  if (!user) redirect("/login");
  // Super Admin inside a client's panel (support session)
  const imp = user.role === "admin" ? parseImp(jar.get(IMP_COOKIE)?.value) : null;
  return <Shell user={user} imp={imp}>{children}</Shell>;
}
