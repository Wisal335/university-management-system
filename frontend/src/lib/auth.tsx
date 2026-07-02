import { jwtDecode } from "jwt-decode";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Role = "admin" | "teacher" | "student";

interface JwtPayload {
  sub?: string;
  username?: string;
  full_name?: string;
  role?: Role;
  user_id?: number;
  exp?: number;
  [k: string]: unknown;
}

interface AuthState {
  token: string | null;
  user: JwtPayload | null;
  role: Role | null;
  login: (token: string) => void;
  logout: () => void;
  ready: boolean;
}

const AuthContext = createContext<AuthState | null>(null);

function decode(token: string): JwtPayload | null {
  try {
    return jwtDecode<JwtPayload>(token);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<JwtPayload | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (t) {
      const u = decode(t);
      if (u && (!u.exp || u.exp * 1000 > Date.now())) {
        setToken(t);
        setUser(u);
      } else {
        localStorage.removeItem("token");
      }
    }
    setReady(true);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      token,
      user,
      role: (user?.role as Role) ?? null,
      ready,
      login: (t: string) => {
        localStorage.setItem("token", t);
        setToken(t);
        setUser(decode(t));
      },
      logout: () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
        if (typeof window !== "undefined") window.location.href = "/login";
      },
    }),
    [token, user, ready]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function dashboardPathFor(role: Role | null): string {
  if (role === "admin") return "/admin/dashboard";
  if (role === "teacher") return "/teacher/dashboard";
  if (role === "student") return "/student/dashboard";
  return "/login";
}
