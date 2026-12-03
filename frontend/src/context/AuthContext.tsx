"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { loginApi } from "@/services/api";

type User = { username: string; role?: string };
type Ctx = {
  user: User | null;
  ready: boolean;
  login: (u: string, p: string) => Promise<void>;
  logout: () => void;
};

const AuthCtx = createContext<Ctx>({} as Ctx);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("drishti_user");
      if (raw) setUser(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  async function login(username: string, password: string) {
    const data = await loginApi(username, password);
    const token = data?.access_token || data?.token;
    if (token) localStorage.setItem("drishti_token", token);
    const u: User = { username: data?.user?.username || data?.username || username, role: data?.role || data?.user?.role };
    localStorage.setItem("drishti_user", JSON.stringify(u));
    setUser(u);
  }

  function logout() {
    localStorage.removeItem("drishti_token");
    localStorage.removeItem("drishti_user");
    setUser(null);
  }

  return <AuthCtx.Provider value={{ user, ready, login, logout }}>{children}</AuthCtx.Provider>;
}
