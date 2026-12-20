"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DEMO_USERS, SESSION_COOKIE, authenticate } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO_USERS[0].email);
  const [password, setPassword] = useState(DEMO_USERS[0].password);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const user = authenticate(email, password);
    if (!user) return setError("Wrong email or password. Use one of the demo accounts below.");
    setLoading(true);
    document.cookie = `${SESSION_COOKIE}=${user.role}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`;
    router.replace(user.home);
    router.refresh();
  };

  return (
    <div className="login-wrap">
      <div className="login-left">
        <div className="brand" style={{ border: 0, color: "#fff" }}><span className="brand-logo" /> LeadPilot CRM</div>
        <h1>
          Every call recorded.<br />Every word understood.<br />
          <span style={{ color: "#a5b4fc" }}>Every lead followed up.</span>
        </h1>
        <p style={{ color: "#cbd5e1", maxWidth: 520, lineHeight: 1.6 }}>
          Lead management CRM for Indian telecalling teams. Calls from Airtel IQ, Tata, Exotel, mobile SIM or desk phones are recorded, transcribed by
          Sarvam in Hindi, English, Hinglish and 20 more Indian languages — right on the lead.
        </p>
        <div className="grid g2" style={{ maxWidth: 440 }}>
          {[["6", "ways to record calls"], ["23", "languages transcribed"], ["~1 min", "hang-up to transcript"], ["8 sec", "new lead to agent"]].map(([v, l]) => (
            <div key={l} style={{ background: "rgba(255,255,255,.07)", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{v}</div>
              <div className="xs" style={{ color: "#cbd5e1" }}>{l}</div>
            </div>
          ))}
        </div>
        <div className="xs" style={{ marginTop: "auto", color: "#94a3b8" }}>Static demo · company names, people and figures shown are sample data</div>
      </div>

      <div className="login-right">
        <form className="login-card" onSubmit={submit}>
          <div>
            <h2 style={{ fontSize: 24 }}>Sign in</h2>
            <p className="muted mt8">Use a demo account to explore each panel.</p>
          </div>
          <div className="field"><label>Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div className="field"><label>Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          {error && <div className="note red">{error}</div>}
          <button className="btn primary" style={{ padding: "11px 14px" }} disabled={loading}>{loading ? "Signing in…" : "Sign in →"}</button>

          <div className="small muted mt8">Demo credentials — click to fill</div>
          {DEMO_USERS.map((u) => (
            <button type="button" key={u.email} className="cred" onClick={() => { setEmail(u.email); setPassword(u.password); setError(""); }}>
              <span className="avatar">{u.initials}</span>
              <span style={{ flex: 1 }}>
                <b className="small">{u.title}</b>
                <div className="xs muted mono">{u.email} · {u.password}</div>
              </span>
              <span className="faint">›</span>
            </button>
          ))}
        </form>
      </div>
    </div>
  );
}
