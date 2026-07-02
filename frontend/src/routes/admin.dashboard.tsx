import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingRows, EmptyState } from "@/components/DataState";
import { Users, GraduationCap, BookOpen, ClipboardList, FileText, Trophy } from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export const Route = createFileRoute("/admin/dashboard")({
  component: AdminDashboard,
});

interface Summary {
  total_students?: number;
  total_teachers?: number;
  total_subjects?: number;
  total_enrollments?: number;
  total_marks_records?: number;
  total_transcripts?: number;
}

interface TopStudent {
  student_id: number;
  full_name: string;
  registration_number: string;
  cgpa: number;
}

interface SubjectPerf {
  subject_code: string;
  subject_name: string;
  average_marks: number;
}

interface SemesterSummary {
  semester?: number;
  session?: string;
  students?: number;
  average_gpa?: number;
  average_cgpa?: number;
}

interface SessionOption {
  session_id: number;
  session_name: string;
  status: string;
}

function AdminDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [top, setTop] = useState<TopStudent[] | null>(null);
  const [perf, setPerf] = useState<SubjectPerf[] | null>(null);
  const [semester, setSemester] = useState("4");
  const [session, setSession] = useState("");
  const [sessions, setSessions] = useState<SessionOption[]>([]);
  const [semSummary, setSemSummary] = useState<SemesterSummary | null>(null);
  const [semLoading, setSemLoading] = useState(false);

  useEffect(() => {
    api.get("/dashboard/summary").then((r) => setSummary(r.data)).catch(showError);
    api.get("/dashboard/top-students").then((r) => setTop(r.data ?? [])).catch(() => setTop([]));
    api.get("/dashboard/subject-performance").then((r) => setPerf(r.data ?? [])).catch(() => setPerf([]));

    api.get("/setup/sessions/active")
      .then((r) => {
        const data = r.data ?? [];
        setSessions(data);
        if (data.length > 0) {
          setSession(data[0].session_name);
        }
      })
      .catch(showError);
  }, []);

  async function loadSemSummary(e: React.FormEvent) {
    e.preventDefault();

    if (!session) return;

    setSemLoading(true);
    try {
      const r = await api.get("/dashboard/semester-summary", {
        params: { semester: Number(semester), session },
      });
      setSemSummary(r.data);
    } catch (err) {
      showError(err);
    } finally {
      setSemLoading(false);
    }
  }

  const cards = [
    { label: "Students", value: summary?.total_students, icon: GraduationCap },
    { label: "Teachers", value: summary?.total_teachers, icon: Users },
    { label: "Subjects", value: summary?.total_subjects, icon: BookOpen },
    { label: "Enrollments", value: summary?.total_enrollments, icon: ClipboardList },
    { label: "Marks Records", value: summary?.total_marks_records, icon: Trophy },
    { label: "Transcripts", value: summary?.total_transcripts, icon: FileText },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" description="Overview of your institution" />

      <div className="mb-8 rounded-[2rem] border border-white/60 bg-white/75 p-6 shadow-xl backdrop-blur-xl">
        <div className="flex flex-col gap-2">
          <div className="text-sm font-bold uppercase tracking-wider text-amber-600">
            Admin Control Center
          </div>
          <h2 className="text-2xl font-black text-slate-950 md:text-3xl">
            Academic Operations Overview
          </h2>
          <p className="max-w-3xl text-sm leading-6 text-slate-600">
            Monitor students, teachers, enrollments, marks records and transcripts from a clean central dashboard.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <div
            key={c.label}
            className="ums-stat-card group relative overflow-hidden rounded-3xl p-5"
          >
            <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#d8b452]/20 blur-2xl transition-all group-hover:bg-[#d8b452]/35" />

            <div className="ums-stat-icon mb-4 flex h-11 w-11 items-center justify-center rounded-2xl">
              <c.icon className="h-5 w-5" />
            </div>

            <div className="text-xs font-bold uppercase tracking-wide text-[#746a60]">
              {c.label}
            </div>

            <div className="mt-2 text-3xl font-black tracking-tight text-[#181716]">
              {c.value ?? "—"}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
                <Trophy className="h-4 w-4" />
              </div>
              Top Students
            </CardTitle>
          </CardHeader>

          <CardContent className="pt-6">
            {top === null ? <LoadingRows rows={4} /> : top.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <Table>
                  <TableHeader className="bg-slate-950">
                    <TableRow className="hover:bg-slate-950">
                      <TableHead className="text-white">Reg #</TableHead>
                      <TableHead className="text-white">Name</TableHead>
                      <TableHead className="text-right text-white">CGPA</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {top.map((s) => (
                      <TableRow key={s.student_id} className="hover:bg-amber-50/70">
                        <TableCell className="font-mono text-xs font-semibold text-slate-700">
                          {s.registration_number}
                        </TableCell>
                        <TableCell className="font-medium text-slate-900">
                          {s.full_name}
                        </TableCell>
                        <TableCell className="text-right font-black text-amber-600">
                          {s.cgpa?.toFixed?.(2) ?? s.cgpa}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-slate-950">Subject Performance</CardTitle>
          </CardHeader>

          <CardContent className="pt-6">
            {perf === null ? <LoadingRows rows={4} /> : perf.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="h-72 rounded-2xl border border-slate-200 bg-white p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perf}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="subject_code" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 12 }} />
                    <Bar dataKey="average_marks" fill="#d8b452" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-slate-950">Semester Summary</CardTitle>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={loadSemSummary} className="mb-5 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <div>
              <Label className="text-slate-700">Semester</Label>
              <Input
                type="number"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="mt-1.5 h-11 rounded-xl border-slate-200 bg-white"
              />
            </div>

            <div>
              <Label className="text-slate-700">Session</Label>
              <Select value={session} onValueChange={setSession}>
                <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-200 bg-white">
                  <SelectValue placeholder="Select session" />
                </SelectTrigger>

                <SelectContent>
                  {sessions.map((s) => (
                    <SelectItem key={s.session_id} value={s.session_name}>
                      {s.session_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                type="submit"
                disabled={semLoading || !session}
                className="h-11 rounded-xl bg-slate-950 px-6 text-white hover:bg-amber-500 hover:text-slate-950"
              >
                {semLoading ? "Loading..." : "Load"}
              </Button>
            </div>
          </form>

          {semSummary && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                ["Semester", semSummary.semester],
                ["Session", semSummary.session],
                ["Students", semSummary.students],
                ["Avg GPA", semSummary.average_gpa],
                ["Avg CGPA", semSummary.average_cgpa],
              ].map(([k, v]) => (
                <div
                  key={String(k)}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {k}
                  </div>
                  <div className="mt-2 text-xl font-black text-slate-950">
                    {v ?? "—"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}