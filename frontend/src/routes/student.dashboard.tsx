import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@tanstack/react-router";
import { User, BookOpen, ClipboardList, FileText, GraduationCap } from "lucide-react";

export const Route = createFileRoute("/student/dashboard")({
  component: StudentDash,
});

interface Profile {
  full_name?: string;
  registration_number?: string;
  department?: string;
  current_semester?: number;
}

interface Transcript {
  cgpa?: number;
  gpa?: number;
}

function StudentDash() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [t, setT] = useState<Transcript[] | Transcript | null>(null);

  useEffect(() => {
    api.get("/student/profile").then((r) => setProfile(r.data)).catch(showError);
    api
      .get("/student/transcript")
      .then((r) => setT(r.data))
      .catch(() => setT(null));
  }, []);

  const latest = Array.isArray(t) ? t[t.length - 1] : t;
  const cgpa = latest?.cgpa;
  const gpa = latest?.gpa;

  return (
    <div>
      <PageHeader
        title={`Welcome, ${profile?.full_name ?? "Student"}`}
        description="Your academic overview"
      />

      <div className="mb-8 rounded-[2rem] border border-white/60 bg-white/75 p-6 shadow-xl backdrop-blur-xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-sm font-bold uppercase tracking-wider text-amber-600">
              Student Portal
            </div>
            <h2 className="mt-2 text-2xl font-black text-slate-950 md:text-3xl">
              Academic Profile Overview
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              View your semester, department, GPA, CGPA and access your academic records from one place.
            </p>
          </div>

          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-950 to-slate-700 text-amber-400 shadow-lg">
            <GraduationCap className="h-8 w-8" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="overflow-hidden rounded-3xl border border-white/60 bg-slate-950 text-white shadow-xl">
          <CardContent className="relative p-5">
            <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-400/20 blur-2xl" />
            <div className="text-xs font-bold uppercase tracking-wide text-slate-400">
              CGPA
            </div>
            <div className="mt-2 text-4xl font-black text-amber-400">
              {cgpa ?? "—"}
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
          <CardContent className="relative p-5">
            <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-400/20 blur-2xl" />
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Latest GPA
            </div>
            <div className="mt-2 text-4xl font-black text-slate-950">
              {gpa ?? "—"}
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
          <CardContent className="p-5">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Semester
            </div>
            <div className="mt-2 text-4xl font-black text-slate-950">
              {profile?.current_semester ?? "—"}
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
          <CardContent className="p-5">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Department
            </div>
            <div className="mt-2 truncate text-2xl font-black text-slate-950">
              {profile?.department ?? "—"}
            </div>
            <div className="mt-1 text-xs font-medium text-slate-500">
              {profile?.registration_number ?? "—"}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-4">
        {[
          { to: "/student/profile", icon: User, label: "Profile" },
          { to: "/student/subjects", icon: BookOpen, label: "My Subjects" },
          { to: "/student/marks", icon: ClipboardList, label: "Marks" },
          { to: "/student/transcript", icon: FileText, label: "Transcript" },
        ].map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="group rounded-3xl border border-white/60 bg-white/80 p-6 shadow-lg backdrop-blur-xl transition-all hover:-translate-y-1 hover:shadow-2xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-amber-400 shadow-lg">
              <c.icon className="h-6 w-6" />
            </div>
            <div className="font-black text-slate-950">{c.label}</div>
            <div className="mt-2 h-1 w-12 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 opacity-0 transition-opacity group-hover:opacity-100" />
          </Link>
        ))}
      </div>
    </div>
  );
}