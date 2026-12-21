export type Role = "super" | "admin" | "tl" | "agent";

export interface DemoUser {
  email: string;
  password: string;
  role: Role;
  name: string;
  initials: string;
  title: string;
  home: string;
}

/** Static demo credentials — no backend, purely for walking through the flow. */
export const DEMO_USERS: DemoUser[] = [
  { email: "admin@acmerealty.in", password: "Admin@123", role: "admin", name: "Rahul Kapoor", initials: "RK", title: "Admin · Acme Realty", home: "/dashboard" },
  { email: "amit@acmerealty.in", password: "Leader@123", role: "tl", name: "Amit Verma", initials: "AV", title: "Team Leader · Acme Realty", home: "/dashboard" },
  { email: "priya@acmerealty.in", password: "Agent@123", role: "agent", name: "Priya Sharma", initials: "PS", title: "Telecaller · Acme Realty", home: "/dashboard" },
  { email: "super@leadpilot.app", password: "Super@123", role: "super", name: "Super Admin", initials: "SA", title: "Platform owner", home: "/super" },
];

export const SESSION_COOKIE = "lp_session";

export function findUser(role: string | undefined): DemoUser | undefined {
  return DEMO_USERS.find((u) => u.role === role);
}

export function authenticate(email: string, password: string): DemoUser | undefined {
  return DEMO_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
}
