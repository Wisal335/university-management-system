import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import {
  BookOpen,
  ClipboardEdit,
  BarChart3,
  GraduationCap,
} from "lucide-react";

export const Route = createFileRoute("/teacher/dashboard")({
  component: TeacherDash,
});

function TeacherDash() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    api
      .get("/teacher/assigned-subjects")
      .then((r) =>
        setCount(
          Array.isArray(r.data)
            ? r.data.length
            : (r.data?.items?.length ?? 0)
        )
      )
      .catch((e) => {
        showError(e);
        setCount(0);
      });
  }, []);

  const cards = [
    {
      label: "Assigned Subjects",
      value: count,
      icon: BookOpen,
      to: "/teacher/assigned-subjects",
    },
    {
      label: "Enter Marks",
      value: "→",
      icon: ClipboardEdit,
      to: "/teacher/marks",
    },
    {
      label: "Student Performance",
      value: "→",
      icon: BarChart3,
      to: "/teacher/performance",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Teacher Dashboard"
        description="Manage your subjects and student progress"
      />

      {/* Hero Banner */}
      <div className="mb-8 rounded-[2rem] border border-white/60 bg-white/75 p-6 shadow-xl backdrop-blur-xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-sm font-bold uppercase tracking-wider text-amber-600">
              Teacher Portal
            </div>

            <h2 className="mt-2 text-2xl font-black text-slate-950 md:text-3xl">
              Academic Management Center
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Manage assigned subjects, enter student marks and monitor
              performance from a centralized dashboard.
            </p>
          </div>

          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-950 to-slate-700 text-amber-400 shadow-lg">
            <GraduationCap className="h-8 w-8" />
          </div>
        </div>
      </div>

      {/* Dashboard Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="group">
            <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 p-6 shadow-xl backdrop-blur-xl transition-all hover:-translate-y-1 hover:shadow-2xl">
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-400/20 blur-2xl" />

              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-amber-400 shadow-lg">
                <c.icon className="h-6 w-6" />
              </div>

              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {c.label}
              </div>

              <div className="mt-3 text-4xl font-black text-slate-950">
                {c.value ?? "—"}
              </div>

              <div className="mt-4 h-1 w-14 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </Link>
        ))}
      </div>

      {/* Tips Section */}
      <Card className="mt-8 overflow-hidden rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-amber-400">
              <GraduationCap className="h-5 w-5" />
            </div>

            <div>
              <h3 className="font-black text-slate-950">
                Teaching Dashboard Guide
              </h3>

              <p className="text-sm text-slate-500">
                Quick shortcuts for daily academic activities
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="font-semibold text-slate-900">
                Assigned Subjects
              </div>
              <div className="mt-2 text-sm text-slate-600">
                View all currently assigned courses and teaching load.
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="font-semibold text-slate-900">
                Enter Marks
              </div>
              <div className="mt-2 text-sm text-slate-600">
                Record internal, midterm and final examination scores.
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="font-semibold text-slate-900">
                Performance
              </div>
              <div className="mt-2 text-sm text-slate-600">
                Review academic progress and student achievement.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}