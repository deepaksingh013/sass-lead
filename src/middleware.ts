import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, findUser } from "@/lib/auth";

const AGENT_ALLOWED = ["/dashboard", "/my-leads", "/follow-ups", "/overdue", "/whatsapp", "/email", "/uploads", "/leads", "/calls", "/screens", "/support"];
const TL_BLOCKED = ["/setup", "/branches", "/users"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const user = findUser(req.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/login") {
    return user ? NextResponse.redirect(new URL(user.home, req.url)) : NextResponse.next();
  }
  // public marketing site: no login needed; logged-out visitors to "/" see it
  if (pathname === "/landing" || pathname.startsWith("/landing/")) return NextResponse.next();
  if (!user) return NextResponse.redirect(new URL(pathname === "/" ? "/landing" : "/login", req.url));
  if (pathname === "/") return NextResponse.redirect(new URL(user.home, req.url));
  if (pathname.startsWith("/my-day")) return NextResponse.redirect(new URL("/dashboard", req.url)); // My Day was merged into the Dashboard

  const isSuper = pathname.startsWith("/super");
  if (isSuper && user.role !== "super") return NextResponse.redirect(new URL(user.home, req.url));
  if (!isSuper && user.role === "super" && pathname !== "/screens") return NextResponse.redirect(new URL("/super", req.url));
  if (user.role === "agent" && !AGENT_ALLOWED.some((p) => pathname.startsWith(p))) return NextResponse.redirect(new URL(user.home, req.url));
  if (user.role === "tl" && TL_BLOCKED.some((p) => pathname.startsWith(p))) return NextResponse.redirect(new URL(user.home, req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next|favicon.ico|.*\\..*).*)"] };
