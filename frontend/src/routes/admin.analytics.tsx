import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingRows, EmptyState } from "@/components/DataState";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";

export const Route = createFileRoute("/admin/analytics")({
  component: Analytics,
});

interface SubjectPerf {
  subject_code: string;
  subject_name: string;
  average_marks: number;
}

interface TopStudent {
  student_id: number;
  full_name: string;
  cgpa: number;
}

interface Student {
  student_id: number;
  department: string;
  current_semester: number;
  status: string;
}

interface Teacher {
  teacher_id: number;
  department: string;
  status: string;
}

interface Subject {
  subject_id: number;
  semester: number;
  status: string;
}

interface Enrollment {
  enrollment_id: number;
  semester: number;
  session: string;
  status: string;
}

function Analytics() {
  const [perf, setPerf] = useState<SubjectPerf[] | null>(null);
  const [top, setTop] = useState<TopStudent[] | null>(null);
  const [students, setStudents] = useState<Student[] | null>(null);
  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [subjects, setSubjects] = useState<Subject[] | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[] | null>(null);

  useEffect(() => {
    api.get("/dashboard/subject-performance").then((r) => setPerf(r.data ?? [])).catch(() => setPerf([]));
    api.get("/dashboard/top-students").then((r) => setTop(r.data ?? [])).catch(() => setTop([]));
    api.get("/admin/students").then((r) => setStudents(r.data ?? [])).catch(() => setStudents([]));
    api.get("/admin/teachers").then((r) => setTeachers(r.data ?? [])).catch(() => setTeachers([]));
    api.get("/admin/subjects").then((r) => setSubjects(r.data ?? [])).catch(() => setSubjects([]));
    api.get("/academic/enrollments").then((r) => setEnrollments(r.data ?? [])).catch(() => setEnrollments([]));
  }, []);

  const loading =
    students === null ||
    teachers === null ||
    subjects === null ||
    enrollments === null;

  const departmentStudents = useMemo(() => {
    if (!students) return [];
    const map = new Map<string, number>();
    students.forEach((s) => {
      map.set(s.department || "Unknown", (map.get(s.department || "Unknown") ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([department, count]) => ({ department, count }));
  }, [students]);

  const departmentTeachers = useMemo(() => {
    if (!teachers) return [];
    const map = new Map<string, number>();
    teachers.forEach((t) => {
      map.set(t.department || "Unknown", (map.get(t.department || "Unknown") ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([department, count]) => ({ department, count }));
  }, [teachers]);

  const semesterEnrollments = useMemo(() => {
    if (!enrollments) return [];
    const map = new Map<number, number>();
    enrollments.forEach((e) => {
      map.set(e.semester, (map.get(e.semester) ?? 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([semester, count]) => ({ semester: `Sem ${semester}`, count }));
  }, [enrollments]);

  const statusData = useMemo(() => {
    const activeStudents = students?.filter((s) => s.status === "Active").length ?? 0;
    const inactiveStudents = students?.filter((s) => s.status !== "Active").length ?? 0;

    return [
      { name: "Active Students", value: activeStudents },
      { name: "Inactive Students", value: inactiveStudents },
    ];
  }, [students]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Advanced Analytics"
        description="Academic performance, enrollment trends, departments, and system overview."
      />

      {loading ? (
        <LoadingRows />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Students" value={students?.length ?? 0} />
          <StatCard title="Total Teachers" value={teachers?.length ?? 0} />
          <StatCard title="Total Subjects" value={subjects?.length ?? 0} />
          <StatCard title="Total Enrollments" value={enrollments?.length ?? 0} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Subject Average Marks">
          {perf === null ? (
            <LoadingRows />
          ) : perf.length === 0 ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perf}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="subject_code" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="average_marks" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Top Students — CGPA">
          {top === null ? (
            <LoadingRows />
          ) : top.length === 0 ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={top}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="full_name" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 4]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="cgpa" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Students by Department">
          {departmentStudents.length === 0 ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStudents}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Teachers by Department">
          {departmentTeachers.length === 0 ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentTeachers}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Enrollment Trend by Semester">
          {semesterEnrollments.length === 0 ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={semesterEnrollments}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="semester" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="count" fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Student Status">
          {statusData.every((x) => x.value === 0) ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={100}
                  label
                >
                  {statusData.map((_, index) => (
                    <Cell key={index} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
      <CardContent className="pt-6">
        <p className="text-sm font-semibold text-slate-500">{title}</p>
        <h2 className="mt-2 text-4xl font-black text-slate-950">{value}</h2>
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-lg font-black text-slate-950">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">{children}</div>
      </CardContent>
    </Card>
  );
}