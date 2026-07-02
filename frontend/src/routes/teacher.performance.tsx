import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LoadingRows, EmptyState } from "@/components/DataState";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { toast } from "sonner";

export const Route = createFileRoute("/teacher/performance")({
  component: Performance,
});

interface StudentOption {
  student_id: number;
  full_name: string;
  registration_number: string;
  department: string;
  semester?: number;
  session?: string;
  subject_code?: string;
  subject_name?: string;
}

interface Row {
  subject_code: string;
  subject_name: string;
  semester: number;
  session: string;
  internal: number;
  mid: number;
  final: number;
  total: number;
  grade: string;
}

function Performance() {
  const [studentId, setStudentId] = useState("");
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(false);

  useEffect(() => {
    loadStudents();
  }, []);

  async function loadStudents() {
    setStudentsLoading(true);
    try {
      const r = await api.get("/teacher/performance/students");
      setStudents(Array.isArray(r.data) ? r.data : r.data?.items ?? []);
    } catch (err) {
      showError(err);
      setStudents([]);
    } finally {
      setStudentsLoading(false);
    }
  }

  const studentOptions = useMemo(() => {
    return students.map((s) => ({
      value: String(s.student_id),
      label: `${s.registration_number} - ${s.full_name}`,
      subLabel: `${s.department}${s.subject_code ? ` | ${s.subject_code}` : ""}`,
    }));
  }, [students]);

  const selectedStudent = useMemo(() => {
    return students.find((s) => String(s.student_id) === studentId);
  }, [students, studentId]);

  const summary = useMemo(() => {
    if (!rows || rows.length === 0) {
      return {
        subjects: 0,
        totalMarks: 0,
        average: 0,
        passed: 0,
        failed: 0,
      };
    }

    const totalMarks = rows.reduce((sum, r) => sum + Number(r.total || 0), 0);
    const failed = rows.filter((r) => r.grade === "F").length;
    const passed = rows.length - failed;

    return {
      subjects: rows.length,
      totalMarks,
      average: Number((totalMarks / rows.length).toFixed(2)),
      passed,
      failed,
    };
  }, [rows]);

  async function loadPerformance(e?: React.FormEvent) {
    e?.preventDefault();

    if (!studentId) {
      toast.error("Please select a student");
      return;
    }

    setLoading(true);
    setRows(null);

    try {
      const r = await api.get(`/teacher/student-performance/${studentId}`);
      setRows(Array.isArray(r.data) ? r.data : r.data?.items ?? []);
    } catch (err) {
      showError(err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Performance"
        description="Select one of your assigned students and view subject-wise performance."
      />

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <form onSubmit={loadPerformance} className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <Label className="mb-1.5 block text-slate-700">Select Student</Label>
              <SearchableSelect
                value={studentId}
                onChange={(value) => setStudentId(value)}
                options={studentOptions}
                placeholder={studentsLoading ? "Loading students..." : "Search by reg no or name"}
              />
            </div>

            <Button
              type="submit"
              disabled={loading || !studentId}
              className="bg-slate-950 text-white hover:bg-amber-500 hover:text-slate-950"
            >
              {loading ? "Loading..." : "Load Performance"}
            </Button>
          </form>

          {selectedStudent && (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="font-semibold text-slate-950">
                {selectedStudent.full_name}
              </p>
              <p className="text-slate-500">
                {selectedStudent.registration_number} · {selectedStudent.department}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {rows && rows.length > 0 && (
        <div className="grid gap-4 md:grid-cols-5">
          <StatCard title="Subjects" value={summary.subjects} />
          <StatCard title="Total Marks" value={summary.totalMarks} />
          <StatCard title="Average" value={summary.average} />
          <StatCard title="Passed" value={summary.passed} />
          <StatCard title="Failed" value={summary.failed} />
        </div>
      )}

      {loading ? (
        <LoadingRows />
      ) : rows === null ? (
        <EmptyState message="Select a student to view performance" />
      ) : rows.length === 0 ? (
        <EmptyState message="No performance records found for this student." />
      ) : (
        <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
          <CardContent className="pt-6">
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <Table>
                <TableHeader className="bg-slate-950">
                  <TableRow>
                    <TableHead className="text-white">Code</TableHead>
                    <TableHead className="text-white">Subject</TableHead>
                    <TableHead className="text-white">Semester</TableHead>
                    <TableHead className="text-white">Session</TableHead>
                    <TableHead className="text-right text-white">Internal</TableHead>
                    <TableHead className="text-right text-white">Mid</TableHead>
                    <TableHead className="text-right text-white">Final</TableHead>
                    <TableHead className="text-right text-white">Total</TableHead>
                    <TableHead className="text-right text-white">Grade</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {rows.map((r, i) => (
                    <TableRow key={i} className="hover:bg-amber-50/70">
                      <TableCell className="font-mono text-xs font-semibold">
                        {r.subject_code}
                      </TableCell>
                      <TableCell className="font-medium text-slate-900">
                        {r.subject_name}
                      </TableCell>
                      <TableCell>{r.semester}</TableCell>
                      <TableCell>{r.session}</TableCell>
                      <TableCell className="text-right">{r.internal}</TableCell>
                      <TableCell className="text-right">{r.mid}</TableCell>
                      <TableCell className="text-right">{r.final}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {r.total}
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                          className={
                            r.grade === "F"
                              ? "rounded-full bg-red-100 px-2 py-1 text-xs font-bold text-red-700"
                              : "rounded-full bg-green-100 px-2 py-1 text-xs font-bold text-green-700"
                          }
                        >
                          {r.grade}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
      <CardContent className="pt-6">
        <p className="text-sm font-semibold text-slate-500">{title}</p>
        <h2 className="mt-2 text-3xl font-black text-slate-950">{value}</h2>
      </CardContent>
    </Card>
  );
}