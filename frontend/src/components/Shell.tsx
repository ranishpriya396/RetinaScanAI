"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Perm, ROLE_INFO, ROLE_LABEL, ROUTE_PERMS, can, normRole } from "@/context/roles";

const NAV: { href: string; label: string; icon: string; perm?: Perm }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/patients", label: "Patients", icon: "👥" },
  { href: "/screenings/upload", label: "New Screening", icon: "👁️", perm: "screening:upload" },
  { href: "/reviews", label: "Review Queue", icon: "🩺", perm: "queue" },
  { href: "/analytics", label: "Analytics", icon: "📈", perm: "analytics" },
  { href: "/reports", label: "Reports", icon: "📄", perm: "reports" },
];

export default function Shell({ children }: { children: ReactNode }) {
  const { user, ready, logout } = useAuth();
  const path = usePathname();
  const router = useRouter();

  const blocked = user
    ? ROUTE_PERMS.some((r) => path.startsWith(r.prefix) && !can(user.role, r.perm))
    : false;

  useEffect(() => {
    if (ready && !user) router.replace("/login");
    else if (ready && blocked) router.replace("/dashboard");
  }, [ready, user, blocked, router]);

  if (!ready || !user || blocked) return <div className="center">Loading…</div>;

  const role = normRole(user.role);
  const active = (href: string) => (href === "/dashboard" ? path === href : path === href || path.startsWith(href + "/"));

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="logo">◉</span> RetinaScan AI
          <small>Diabetic Retinopathy Screening</small>
        </div>
        <nav>
          {NAV.filter((n) => !n.perm || can(user.role, n.perm)).map((n) => (
            <Link key={n.href} href={n.href} className={active(n.href) ? "active" : ""}>
              <span>{n.icon}</span> {n.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="who">
            <b>{user.username}</b>
            <div><span className="role-pill">{ROLE_LABEL[role]}</span></div>
            <div style={{ fontSize: ".72rem", marginTop: 4, opacity: 0.8 }}>{ROLE_INFO[role]}</div>
          </div>
          <button className="btn ghost" onClick={() => { logout(); router.replace("/login"); }}>
            Log out
          </button>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
