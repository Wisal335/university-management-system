import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut, Menu, GraduationCap, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function DashboardLayout({
  items,
  title,
  children,
}: {
  items: NavItem[];
  title: string;
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(216,180,82,0.18),transparent_30%),radial-gradient(circle_at_top_right,rgba(148,163,184,0.18),transparent_32%),linear-gradient(135deg,#f8f3eb_0%,#f5efe5_46%,#e9eef8_100%)]">
      <div className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/40 bg-white/75 backdrop-blur-xl px-4 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-slate-950 to-slate-700 text-amber-400 shadow-md">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-bold text-slate-950">{title}</span>
        </div>

        <Button variant="ghost" size="icon" onClick={() => setOpen((o) => !o)}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      <div className="flex">
        <aside
          className={cn(
            "fixed lg:sticky top-0 left-0 z-30 h-screen w-72 shrink-0 border-r border-[#ddd1c0] bg-[#eee6da]/95 text-[#181716] shadow-2xl backdrop-blur-xl transition-transform",
            "lg:translate-x-0",
            open ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex h-20 items-center gap-3 border-b border-[#ddd1c0] px-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1b1a18] to-[#3a311f] text-[#d8b452] shadow-lg">
              <GraduationCap className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <div className="truncate text-base font-black leading-tight tracking-tight text-[#181716]">
                {title}
              </div>
              <div className="text-xs text-[#746a60]">University Portal</div>
            </div>
          </div>

          <div className="flex h-[calc(100vh-5rem)] flex-col">
            <nav className="flex-1 overflow-y-auto p-4 pb-4">
              <div className="flex flex-col gap-1.5">
                {items.map((it) => {
                  const active = pathname === it.to;
                  const Icon = it.icon;

                  return (
                    <Link
                      key={it.to}
                      to={it.to}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-all",
                        active
                          ? "bg-[#fffdf9] text-[#181716] shadow-lg shadow-black/5 ring-1 ring-[#e2d6c6]"
                          : "text-[#574f47] hover:bg-[#fffdf9]/80 hover:text-[#181716]"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active
                            ? "text-[#d8b452]"
                            : "text-[#8b8176] group-hover:text-[#d8b452]"
                        )}
                      />
                      <span className="truncate">{it.label}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>

            <div className="shrink-0 border-t border-[#ddd1c0] bg-transparent p-4">
              <div className="mb-3 rounded-2xl border border-[#e2d6c6] bg-[#fffdf9]/70 px-4 py-3 shadow-inner">
                <div className="truncate text-sm font-bold leading-5 text-[#181716]">
                  {String(user?.full_name ?? user?.username ?? "User")}
                </div>
                <div className="mt-1 text-xs leading-4 text-[#746a60]">
                  {user?.role ?? "Role"}
                </div>
              </div>

              <Button
                onClick={logout}
                size="sm"
                className="ums-logout-btn w-full bg-[#181716] text-white hover:bg-[#d8b452] hover:text-[#181716]"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </div>
          </div>
        </aside>

        {open && (
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-20 bg-black/50 backdrop-blur-sm lg:hidden"
          />
        )}

        <main className="flex-1 min-w-0 p-4 md:p-8">
          <div className="mx-auto mb-8 flex max-w-[1500px] items-center justify-end gap-4">
            <div className="rounded-full border border-[#e2d6c6] bg-[#fffdf9]/82 px-5 py-3 text-sm font-bold text-[#181716] shadow-lg">
              {String(user?.role ?? title)}
            </div>
          </div>
          <div className="mx-auto max-w-[1500px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl md:text-4xl font-black tracking-tight text-slate-950">
          {title}
        </h1>

        {description && (
          <p className="mt-2 text-sm md:text-base text-slate-600">
            {description}
          </p>
        )}
      </div>

      {actions}
    </div>
  );
}