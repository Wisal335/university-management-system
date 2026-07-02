import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  GraduationCap,
  Shield,
  BookOpen,
  Users,
  BarChart3,
  Sparkles,
  ArrowRight,
  Database,
  Lock,
  Mail,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "University Management System" },
      {
        name: "description",
        content:
          "Modern portal for administrators, teachers, and students to manage university operations.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(245,158,11,0.22),transparent_32%),radial-gradient(circle_at_80%_10%,rgba(15,23,42,0.18),transparent_28%),linear-gradient(135deg,#f8fafc_0%,#eef2ff_42%,#fef3c7_100%)] text-slate-950">
      <header className="sticky top-0 z-30 border-b border-white/40 bg-white/75 backdrop-blur-xl shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-950 to-slate-700 text-amber-400 shadow-lg">
              <GraduationCap className="h-5 w-5" />
            </div>

            <div>
              <div className="text-sm font-black leading-tight">
                UniPortal
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                University Management System
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <Link to="/" className="hover:text-slate-950">
              Home
            </Link>
            <Link to="/about" className="hover:text-slate-950">
              About
            </Link>
          </nav>

          <Link to="/login">
            <Button className="bg-slate-950 text-white hover:bg-amber-500 hover:text-slate-950">
              Login
            </Button>
          </Link>
        </div>
      </header>

      <section className="relative">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-10 top-24 h-72 w-72 rounded-full bg-amber-400/25 blur-3xl" />
          <div className="absolute right-20 top-36 h-80 w-80 rounded-full bg-slate-900/15 blur-3xl" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 md:grid-cols-2 md:py-28">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-white/70 px-4 py-2 text-xs font-bold text-slate-700 shadow-sm backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Smart University Management Platform
            </div>

            <h1 className="text-4xl font-black leading-tight tracking-tight text-slate-950 md:text-6xl">
              Manage your university from one modern portal.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 md:text-lg">
              A complete academic management system for admins, teachers, and
              students to manage users, subjects, enrollments, marks,
              transcripts, and analytics with a clean professional workflow.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/login">
                <Button
                  size="lg"
                  className="gap-2 rounded-xl bg-slate-950 px-7 text-white shadow-xl shadow-slate-900/20 hover:bg-amber-500 hover:text-slate-950"
                >
                  Get Started <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>

              <Link to="/about">
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-xl border-slate-300 bg-white/70 px-7 text-slate-800 backdrop-blur hover:bg-white"
                >
                  Learn More
                </Button>
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 max-w-lg">
              {[
                { value: "3", label: "Roles" },
                { value: "10+", label: "Modules" },
                { value: "24/7", label: "Access" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl border border-white/60 bg-white/70 p-4 text-center shadow-md backdrop-blur"
                >
                  <div className="text-2xl font-black text-slate-950">
                    {s.value}
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-500">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="rounded-[2rem] border border-white/60 bg-white/70 p-5 shadow-2xl backdrop-blur-xl">
              <div className="rounded-[1.5rem] bg-slate-950 p-6 text-white shadow-xl">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Academic Overview</p>
                    <h3 className="text-xl font-black">Live Dashboard</h3>
                  </div>
                  <div className="rounded-xl bg-amber-400 px-3 py-1 text-xs font-black text-slate-950">
                    Active
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    { label: "Students", value: "500+", icon: Users },
                    { label: "Teachers", value: "50+", icon: Shield },
                    { label: "Subjects", value: "100+", icon: BookOpen },
                    { label: "Reports", value: "Live", icon: BarChart3 },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-white/10 bg-white/10 p-4"
                    >
                      <item.icon className="mb-3 h-5 w-5 text-amber-400" />
                      <div className="text-2xl font-black">{item.value}</div>
                      <div className="text-xs text-slate-400">{item.label}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4">
                  <div className="flex items-center gap-3">
                    <Database className="h-5 w-5 text-amber-400" />
                    <div>
                      <div className="text-sm font-bold">Secure Records</div>
                      <div className="text-xs text-slate-400">
                        Marks, enrollments and transcripts managed safely.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-black tracking-tight md:text-4xl">
            Built for every role
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            Each user gets a dedicated dashboard with the tools they need.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Shield,
              title: "Admin",
              desc: "Manage users, subjects, enrollments, teacher assignments, reports and transcripts.",
            },
            {
              icon: BookOpen,
              title: "Teacher",
              desc: "View assigned subjects, see enrolled students, enter marks and track performance.",
            },
            {
              icon: GraduationCap,
              title: "Student",
              desc: "Access profile, enrolled subjects, marks, GPA, CGPA and transcripts.",
            },
          ].map((c) => (
            <div
              key={c.title}
              className="group relative overflow-hidden rounded-3xl border border-white/60 bg-white/75 p-7 shadow-lg backdrop-blur-xl transition-all hover:-translate-y-1 hover:shadow-2xl"
            >
              <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-950 to-slate-700 text-amber-400 shadow-lg">
                <c.icon className="h-7 w-7" />
              </div>

              <h3 className="text-xl font-black text-slate-950">{c.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{c.desc}</p>

              <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-amber-300 to-amber-500 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Users,
              title: "User Management",
              desc: "Create admins, teachers and students with automatic email credentials.",
            },
            {
              icon: Lock,
              title: "Secure Access",
              desc: "JWT authentication, role-based dashboards and controlled access for every user.",
            },
            {
              icon: BarChart3,
              title: "Academic Analytics",
              desc: "Track top students, subject performance and semester summaries in real time.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-3xl border border-slate-200/70 bg-slate-950 p-7 text-white shadow-xl transition-all hover:-translate-y-1 hover:shadow-2xl"
            >
              <f.icon className="mb-4 h-7 w-7 text-amber-400" />
              <h3 className="text-lg font-black">{f.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-300">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <div className="mx-auto mb-10 max-w-2xl">
          <div className="mb-3 inline-flex rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-1.5 text-xs font-semibold text-amber-700">
            Project Team
          </div>

          <h2 className="text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
            Built by the UniPortal Team
          </h2>

          <p className="mt-3 text-slate-600">
            A dedicated team focused on building a clean, reliable and modern
            academic management system.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              name: "AFTAB ALI",
              role: "BACKEND DEVELOPER",
              initials: "AA",
            },
            {
              name: "WISAL AFRIDI",
              role: "FRONT END DEVELOPER",
              initials: "WA",
            },
            {
              name: "DANYAL SHOUKAT",
              role: "DATABASE DEVELOPER",
              initials: "DS",
            },
          ].map((member) => (
            <div
              key={member.name}
              className="group rounded-3xl border border-white/60 bg-white/75 p-6 shadow-lg backdrop-blur-xl transition-all hover:-translate-y-1 hover:border-amber-400/60 hover:shadow-2xl"
            >
              <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-950 to-slate-700 text-xl font-black text-amber-400 shadow-lg shadow-slate-900/20">
                {member.initials}
              </div>

              <h3 className="text-lg font-black tracking-wide text-slate-950">
                {member.name}
              </h3>

              <p className="mt-2 text-sm font-semibold text-amber-600">
                {member.role}
              </p>

              <div className="mx-auto mt-5 h-1 w-16 rounded-full bg-gradient-to-r from-amber-300 to-amber-500" />
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20">
        <div className="rounded-[2rem] border border-white/60 bg-slate-950 p-8 text-center text-white shadow-2xl md:p-12">
          <Mail className="mx-auto mb-4 h-9 w-9 text-amber-400" />
          <h2 className="text-2xl font-black md:text-3xl">
            Ready to manage academic operations smarter?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-300">
            Login to access the dashboard and start managing university records
            through a secure and modern portal.
          </p>

          <Link to="/login">
            <Button
              size="lg"
              className="mt-7 rounded-xl bg-amber-400 px-8 text-slate-950 hover:bg-amber-300"
            >
              Open Portal
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/40 bg-white/50 py-8 text-center text-sm font-medium text-slate-600 backdrop-blur">
        © {new Date().getFullYear()} University Management System. All rights reserved.
      </footer>
    </div>
  );
}