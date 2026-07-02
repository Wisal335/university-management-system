import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Search, Users } from "lucide-react";

export const Route = createFileRoute("/teacher/students")({
  component: TeacherStudentsPage,
});

interface AssignedStudent {
  student_id: number;
  full_name: string;
  registration_number: string;
  department: string;
  semester: number;
  session: string;
  subject_id?: number;
  subject_code?: string;
  subject_name?: string;
}

function TeacherStudentsPage() {
  const [rows, setRows] = useState<AssignedStudent[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  async function loadStudents() {
    setLoading(true);
    setRows(null);

    try {
      const r = await api.get("/teacher/students");
      setRows(Array.isArray(r.data) ? r.data : r.data?.items ?? []);
    } catch (err) {
      showError(err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  const filteredRows = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q || !rows) return rows ?? [];

    return rows.filter(
      (s) =>
        s.full_name?.toLowerCase().includes(q) ||
        s.registration_number?.toLowerCase().includes(q) ||
        s.department?.toLowerCase().includes(q) ||
        s.subject_code?.toLowerCase().includes(q) ||
        s.subject_name?.toLowerCase().includes(q) ||
        s.session?.toLowerCase().includes(q) ||
        String(s.student_id).includes(q) ||
        String(s.semester).includes(q)
    );
  }, [rows, search]);

  const totalSubjects = useMemo(() => {
    const set = new Set<string>();
    rows?.forEach((r) => {
      if (r.subject_id) set.add(String(r.subject_id));
      else if (r.subject_code) set.add(r.subject_code);
    });
    return set.size;
  }, [rows]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned Students"
        description="View all students enrolled in subjects assigned to you."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard title="Total Assigned Rows" value={rows?.length ?? 0} />
        <StatCard title="Subjects Covered" value={totalSubjects} />
        <StatCard title="Filtered Results" value={filteredRows.length} />
      </div>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-black text-slate-950">
                <Users className="h-5 w-5" />
                Student List
              </h2>
              <p className="text-sm text-slate-500">
                Search by student, registration number, department, subject, session or semester.
              </p>
            </div>

            <div className="w-full md:w-96">
              <Label className="mb-1.5 block text-slate-700">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search assigned student..."
                />
              </div>
            </div>
          </div>

          {loading ? (
            <LoadingRows />
          ) : rows === null ? (
            <EmptyState message="Loading assigned students..." />
          ) : filteredRows.length === 0 ? (
            <EmptyState message="No assigned students found." />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <Table>
                <TableHeader className="bg-slate-950">
                  <TableRow>
                    <TableHead className="text-white">Student ID</TableHead>
                    <TableHead className="text-white">Name</TableHead>
                    <TableHead className="text-white">Reg #</TableHead>
                    <TableHead className="text-white">Department</TableHead>
                    <TableHead className="text-white">Subject</TableHead>
                    <TableHead className="text-white">Semester</TableHead>
                    <TableHead className="text-white">Session</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredRows.map((s, index) => (
                    <TableRow
                      key={`${s.student_id}-${s.subject_id ?? s.subject_code ?? index}-${s.session}`}
                      className="hover:bg-amber-50/70"
                    >
                      <TableCell className="font-mono text-xs font-semibold">
                        {s.student_id}
                      </TableCell>
                      <TableCell className="font-medium text-slate-900">
                        {s.full_name}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {s.registration_number}
                      </TableCell>
                      <TableCell>{s.department}</TableCell>
                      <TableCell>
                        {s.subject_code || s.subject_name ? (
                          <span>
                            <span className="font-mono text-xs font-semibold">
                              {s.subject_code ?? ""}
                            </span>
                            {s.subject_name ? ` - ${s.subject_name}` : ""}
                          </span>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>{s.semester}</TableCell>
                      <TableCell>{s.session}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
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