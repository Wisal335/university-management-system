import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { api, showError } from "@/lib/api";
import { useAuth, dashboardPathFor, type Role } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  GraduationCap,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  BookOpen,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Login — UniPortal" }] }),
  component: Login,
});

function Login() {
  const { login, ready, role } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && role) {
      navigate({ to: dashboardPathFor(role) });
    }
  }, [ready, role, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    if (!username || !password) {
      toast.error("Username and password are required");
      return;
    }

    setLoading(true);

    try {
      const form = new URLSearchParams();
      form.append("username", username);
      form.append("password", password);

      const res = await api.post<{ access_token: string; token_type: string }>(
        "/auth/login",
        form,
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
      );

      login(res.data.access_token);
      toast.success("Welcome back!");

      const token = res.data.access_token;

      try {
        const payload = JSON.parse(atob(token.split(".")[1])) as { role?: Role };
        navigate({ to: dashboardPathFor(payload.role ?? null) });
      } catch {
        navigate({ to: "/" });
      }
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(245,158,11,0.25),transparent_30%),radial-gradient(circle_at_80%_15%,rgba(15,23,42,0.22),transparent_32%),linear-gradient(135deg,#f8fafc_0%,#eef2ff_45%,#fef3c7_100%)] p-4">
      <div className="absolute left-10 top-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="absolute bottom-10 right-10 h-80 w-80 rounded-full bg-slate-900/15 blur-3xl" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl items-center justify-center">
        <div className="grid w-full items-center gap-10 lg:grid-cols-2">
          <div className="hidden lg:block">
            <Link to="/" className="mb-10 inline-flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-950 to-slate-700 text-amber-400 shadow-xl">
                <GraduationCap className="h-6 w-6" />
              </div>

              <div>
                <div className="text-lg font-black text-slate-950">
                  UniPortal
                </div>
                <div className="text-xs font-medium text-slate-500">
                  University Management System
                </div>
              </div>
            </Link>

            <div className="max-w-xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-white/70 px-4 py-2 text-xs font-bold text-slate-700 shadow-sm backdrop-blur">
                <ShieldCheck className="h-4 w-4 text-amber-500" />
                Secure Academic Access
              </div>

              <h1 className="text-5xl font-black leading-tight tracking-tight text-slate-950">
                Sign in to manage your academic workflow.
              </h1>

              <p className="mt-6 text-lg leading-8 text-slate-600">
                Access your role-based dashboard for university management,
                academic records, marks, transcripts, and real-time analytics.
              </p>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {[
                  { icon: ShieldCheck, title: "Secure", text: "JWT Login" },
                  { icon: BookOpen, title: "Academic", text: "Records" },
                  { icon: BarChart3, title: "Analytics", text: "Reports" },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/60 bg-white/70 p-5 shadow-lg backdrop-blur"
                  >
                    <item.icon className="mb-3 h-6 w-6 text-amber-500" />
                    <div className="font-black text-slate-950">
                      {item.title}
                    </div>
                    <div className="text-sm text-slate-500">{item.text}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 flex justify-center lg:hidden">
              <Link to="/" className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-950 to-slate-700 text-amber-400 shadow-xl">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-black text-slate-950">UniPortal</div>
                  <div className="text-xs text-slate-500">University Portal</div>
                </div>
              </Link>
            </div>

            <div className="rounded-[2rem] border border-white/60 bg-white/80 p-8 shadow-2xl backdrop-blur-xl">
              <div className="mb-7 text-center">
                <h1 className="text-3xl font-black tracking-tight text-slate-950">
                  Welcome back
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Enter your credentials to continue
                </p>
              </div>

              <form onSubmit={onSubmit} className="space-y-5">
                <div>
                  <Label htmlFor="username" className="text-slate-700">
                    Username
                  </Label>

                  <div className="relative mt-2">
                    <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="username"
                      className="h-12 rounded-xl border-slate-200 bg-white pl-10 text-slate-950 shadow-sm focus-visible:ring-amber-400"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin"
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="password" className="text-slate-700">
                    Password
                  </Label>

                  <div className="relative mt-2">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      className="h-12 rounded-xl border-slate-200 bg-white pl-10 pr-10 text-slate-950 shadow-sm focus-visible:ring-amber-400"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="h-12 w-full rounded-xl bg-slate-950 font-bold text-white shadow-xl shadow-slate-900/20 hover:bg-amber-500 hover:text-slate-950"
                >
                  {loading ? "Signing in..." : "Sign in"}
                  {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                </Button>
              </form>

              <div className="mt-6 rounded-2xl border border-amber-300/40 bg-amber-50/80 p-4 text-xs text-slate-700">
                <div className="mb-2 font-black text-slate-950">
                  Demo Accounts
                </div>

                <div className="grid gap-1.5">
                  <div>
                    <span className="font-bold">Admin:</span> admin / 123456
                  </div>
                  <div>
                    <span className="font-bold">Teacher:</span> teacher1 / 123456
                  </div>
                  <div>
                    <span className="font-bold">Student:</span> student1 / 123456
                  </div>
                </div>
              </div>

              <div className="mt-6 text-center text-sm text-slate-500">
                <Link to="/" className="font-semibold text-slate-800 hover:text-amber-600">
                  Back to home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}