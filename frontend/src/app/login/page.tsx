"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { errMsg, registerApi } from "@/services/api";
import { ErrorBox } from "@/components/ui";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [role, setRole] = useState("doctor");
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setOk("");
    setBusy(true);
    try {
      if (mode === "register") {
        await registerApi(username, password, role);
        setOk("Account created. You can log in now.");
        setMode("login");
      } else {
        await login(username, password);
        router.replace("/dashboard");
      }
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <h1>◉ RetinaScan AI</h1>
        <p className="sub">Explainable diabetic retinopathy screening</p>
        <ErrorBox msg={err} />
        {ok && <div className="alert ok">{ok}</div>}
        <label>
          Username
          <input className="input" value={username} onChange={(e) => setU(e.target.value)} required autoFocus />
        </label>
        <label>
          Password
          <input className="input" type="password" value={password} onChange={(e) => setP(e.target.value)} required />
        </label>
        {mode === "register" && (
          <label>
            Role
            <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="doctor">Doctor</option>
              <option value="technician">Technician</option>
              <option value="admin">Admin</option>
            </select>
          </label>
        )}
        <button className="btn" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
        <p className="sub" style={{ marginTop: 14, marginBottom: 0 }}>
          {mode === "login" ? "No account? " : "Have an account? "}
          <button type="button" className="link" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Register" : "Log in"}
          </button>
        </p>
      </form>
    </div>
  );
}
