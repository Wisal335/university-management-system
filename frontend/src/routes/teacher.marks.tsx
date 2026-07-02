import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Upload,
  CheckCircle,
  XCircle,
  FileText,
  Search,
  Edit,
  Trash2,
  Lock,
  RefreshCw,
  X,
} from "lucide-react";

export const Route = createFileRoute("/teacher/marks")({
  component: EnterMarks,
});

interface MarksResponse {
  total_obtained?: number;
  grade?: string;
  teacher_id?: number;
}

type AssignedStudent = {
  student_id: number;
  full_name: string;
  registration_number: string;
  department: string;
  semester: number;
  session: string;
  subject_id?: number;
  subject_code?: string;
  subject_name?: string;
};

type AssignedSubject = {
  subject_id: number;
  subject_code: string;
  subject_name: string;
  semester: number;
  session?: string;
};

type ImportRow = {
  row: number;
  student_id: string;
  subject_id: string;
  status: "success" | "error";
  total?: number;
  grade?: string;
  error?: string;
};

type ImportResult = {
  message: string;
  total_rows: number;
  success_count: number;
  error_count: number;
  results: ImportRow[];
};

type ExistingMarks = {
  marks_id: number;
  student_id?: number;
  student_name: string;
  registration_number: string;
  subject_id?: number;
  subject_code: string;
  subject_name: string;
  semester: number;
  session: string;
  internal_obtained: number;
  mid_obtained: number;
  final_obtained: number;
  total_obtained: number;
  grade: string;
  entry_date?: string;
  last_updated?: string;
  is_locked: boolean;
  lock_reason?: string;
};

const initial = {
  student_id: "",
  subject_id: "",
  semester: "",
  session: "",
  internal_obtained: "",
  mid_obtained: "",
  final_obtained: "",
  entry_date: new Date().toISOString().slice(0, 10),
};

const editInitial = {
  marks_id: "",
  internal_obtained: "",
  mid_obtained: "",
  final_obtained: "",
  entry_date: new Date().toISOString().slice(0, 10),
};

function EnterMarks() {
  const [v, setV] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MarksResponse | null>(null);

  const [students, setStudents] = useState<AssignedStudent[]>([]);
  const [subjects, setSubjects] = useState<AssignedSubject[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [existingMarks, setExistingMarks] = useState<ExistingMarks[]>([]);
  const [marksLoading, setMarksLoading] = useState(false);
  const [marksSearch, setMarksSearch] = useState("");

  const [editingMarks, setEditingMarks] = useState<ExistingMarks | null>(null);
  const [editForm, setEditForm] = useState(editInitial);
  const [editLoading, setEditLoading] = useState(false);

  const [csvLoading, setCsvLoading] = useState(false);
  const [csvResult, setCsvResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof typeof initial, val: string) =>
    setV((p) => ({ ...p, [k]: val }));

  const setEdit = (k: keyof typeof editInitial, val: string) =>
    setEditForm((p) => ({ ...p, [k]: val }));

  useEffect(() => {
    loadDropdownData();
    loadExistingMarks();
  }, []);

  async function loadDropdownData() {
    setLoadingData(true);

    try {
      const [studentsRes, subjectsRes] = await Promise.all([
        api.get("/teacher/students"),
        api.get("/teacher/assigned-subjects"),
      ]);

      setStudents(Array.isArray(studentsRes.data) ? studentsRes.data : studentsRes.data?.items ?? []);
      setSubjects(Array.isArray(subjectsRes.data) ? subjectsRes.data : subjectsRes.data?.items ?? []);
    } catch (err) {
      showError(err);
    } finally {
      setLoadingData(false);
    }
  }

  async function loadExistingMarks() {
    setMarksLoading(true);

    try {
      const res = await api.get("/teacher/marks");
      setExistingMarks(Array.isArray(res.data) ? res.data : res.data?.items ?? []);
    } catch (err) {
      showError(err);
      setExistingMarks([]);
    } finally {
      setMarksLoading(false);
    }
  }

  const studentOptions = useMemo(() => {
    const unique = new Map<number, AssignedStudent>();

    students.forEach((s) => {
      if (!unique.has(s.student_id)) unique.set(s.student_id, s);
    });

    return Array.from(unique.values()).map((s) => ({
      value: String(s.student_id),
      label: `${s.registration_number} - ${s.full_name}`,
      subLabel: `${s.department}${s.subject_code ? ` | ${s.subject_code}` : ""}`,
    }));
  }, [students]);

  const subjectOptions = useMemo(() => {
    return subjects.map((s) => ({
      value: String(s.subject_id),
      label: `${s.subject_code} - ${s.subject_name}`,
      subLabel: `Semester ${s.semester}${s.session ? ` | ${s.session}` : ""}`,
    }));
  }, [subjects]);

  const filteredMarks = useMemo(() => {
    const q = marksSearch.toLowerCase().trim();

    if (!q) return existingMarks;

    return existingMarks.filter(
      (m) =>
        m.student_name?.toLowerCase().includes(q) ||
        m.registration_number?.toLowerCase().includes(q) ||
        m.subject_code?.toLowerCase().includes(q) ||
        m.subject_name?.toLowerCase().includes(q) ||
        m.session?.toLowerCase().includes(q) ||
        m.grade?.toLowerCase().includes(q) ||
        String(m.semester).includes(q) ||
        String(m.marks_id).includes(q)
    );
  }, [existingMarks, marksSearch]);

  function handleSubjectChange(subjectId: string) {
    const subject = subjects.find((s) => String(s.subject_id) === subjectId);

    setV((p) => ({
      ...p,
      subject_id: subjectId,
      semester: subject?.semester ? String(subject.semester) : p.semester,
      session: subject?.session ?? p.session,
    }));
  }

  function handleStudentChange(studentId: string) {
    const student = students.find((s) => String(s.student_id) === studentId);

    setV((p) => ({
      ...p,
      student_id: studentId,
      semester: student?.semester ? String(student.semester) : p.semester,
      session: student?.session ?? p.session,
      subject_id: student?.subject_id ? String(student.subject_id) : p.subject_id,
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    const req = ["student_id", "subject_id", "semester", "session", "entry_date"] as const;
    for (const r of req) {
      if (!v[r]) {
        toast.error(`${r.replace("_", " ")} required`);
        return;
      }
    }

    setLoading(true);
    setResult(null);

    try {
      const payload = {
        student_id: Number(v.student_id),
        subject_id: Number(v.subject_id),
        semester: Number(v.semester),
        session: v.session,
        internal_obtained: Number(v.internal_obtained) || 0,
        mid_obtained: Number(v.mid_obtained) || 0,
        final_obtained: Number(v.final_obtained) || 0,
        entry_date: v.entry_date,
      };

      const r = await api.post<MarksResponse>("/teacher/marks", payload);

      setResult(r.data);
      toast.success(`Marks saved · Grade ${r.data.grade ?? "—"}`);
      setV(initial);
      await loadExistingMarks();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  function startEdit(marks: ExistingMarks) {
    if (marks.is_locked) {
      toast.error(marks.lock_reason || "This marks record is locked");
      return;
    }

    setEditingMarks(marks);
    setEditForm({
      marks_id: String(marks.marks_id),
      internal_obtained: String(marks.internal_obtained ?? 0),
      mid_obtained: String(marks.mid_obtained ?? 0),
      final_obtained: String(marks.final_obtained ?? 0),
      entry_date: marks.entry_date ? String(marks.entry_date).slice(0, 10) : new Date().toISOString().slice(0, 10),
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingMarks(null);
    setEditForm(editInitial);
  }

  async function updateMarks(e: React.FormEvent) {
    e.preventDefault();

    if (!editingMarks) return;

    setEditLoading(true);

    try {
      const payload = {
        internal_obtained: Number(editForm.internal_obtained) || 0,
        mid_obtained: Number(editForm.mid_obtained) || 0,
        final_obtained: Number(editForm.final_obtained) || 0,
        entry_date: editForm.entry_date || null,
      };

      const res = await api.patch(`/teacher/marks/${editingMarks.marks_id}`, payload);

      toast.success(`Marks updated · Grade ${res.data?.grade ?? "—"}`);
      cancelEdit();
      await loadExistingMarks();
    } catch (err) {
      showError(err);
    } finally {
      setEditLoading(false);
    }
  }

  async function deleteMarks(marks: ExistingMarks) {
    if (marks.is_locked) {
      toast.error(marks.lock_reason || "This marks record is locked");
      return;
    }

    const ok = window.confirm(
      `Delete marks for ${marks.student_name} in ${marks.subject_code}?`
    );

    if (!ok) return;

    try {
      await api.delete(`/teacher/marks/${marks.marks_id}`);
      toast.success("Marks deleted successfully");
      await loadExistingMarks();
    } catch (err) {
      showError(err);
    }
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".csv")) {
      toast.error("Please upload a .csv file");
      return;
    }

    setCsvLoading(true);
    setCsvResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await api.post<ImportResult>("/teacher/import/marks", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setCsvResult(res.data);

      if (res.data.success_count > 0) {
        toast.success(`${res.data.success_count} marks record(s) saved`);
        await loadExistingMarks();
      }

      if (res.data.error_count > 0) {
        toast.error(`${res.data.error_count} row(s) failed`);
      }
    } catch (err) {
      showError(err);
    } finally {
      setCsvLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function downloadSampleCsv() {
    const headers =
      "student_id,subject_id,semester,session,internal_obtained,mid_obtained,final_obtained,entry_date";

    const sample = [
      "1,2,1,Spring 2026,15,22,40,2026-06-01",
      "2,2,1,Spring 2026,18,25,45,2026-06-01",
      "3,2,1,Spring 2026,12,20,35,2026-06-01",
    ].join("\n");

    const blob = new Blob([headers + "\n" + sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "marks_sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enter Marks"
        description="Record, update, delete, and bulk-upload marks. Generated transcripts lock marks automatically."
      />

      {editingMarks && (
        <Card className="rounded-3xl border border-amber-200 bg-amber-50/90 shadow-xl backdrop-blur-xl">
          <CardContent className="pt-6">
            <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-950">
                  Edit Marks
                </h2>
                <p className="text-sm text-slate-600">
                  {editingMarks.student_name} · {editingMarks.registration_number} · {editingMarks.subject_code}
                </p>
              </div>

              <Button type="button" variant="outline" size="sm" onClick={cancelEdit}>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            </div>

            <form onSubmit={updateMarks} className="grid gap-4 md:grid-cols-4">
              <F label="Internal obtained">
                <Input
                  type="number"
                  step="0.01"
                  value={editForm.internal_obtained}
                  onChange={(e) => setEdit("internal_obtained", e.target.value)}
                />
              </F>

              <F label="Mid obtained">
                <Input
                  type="number"
                  step="0.01"
                  value={editForm.mid_obtained}
                  onChange={(e) => setEdit("mid_obtained", e.target.value)}
                />
              </F>

              <F label="Final obtained">
                <Input
                  type="number"
                  step="0.01"
                  value={editForm.final_obtained}
                  onChange={(e) => setEdit("final_obtained", e.target.value)}
                />
              </F>

              <F label="Entry date">
                <Input
                  type="date"
                  value={editForm.entry_date}
                  onChange={(e) => setEdit("entry_date", e.target.value)}
                />
              </F>

              <div className="md:col-span-4">
                <Button
                  type="submit"
                  disabled={editLoading}
                  className="bg-slate-950 text-white hover:bg-amber-500 hover:text-slate-950"
                >
                  {editLoading ? "Updating..." : "Update Marks"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <h2 className="mb-4 text-lg font-black text-slate-950">Manual Marks Entry</h2>

          <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
            <F label="Student *">
              <SearchableSelect
                value={v.student_id}
                onChange={handleStudentChange}
                options={studentOptions}
                placeholder={loadingData ? "Loading students..." : "Search student"}
              />
            </F>

            <F label="Subject *">
              <SearchableSelect
                value={v.subject_id}
                onChange={handleSubjectChange}
                options={subjectOptions}
                placeholder={loadingData ? "Loading subjects..." : "Search subject"}
              />
            </F>

            <F label="Semester *">
              <Input
                type="number"
                value={v.semester}
                onChange={(e) => set("semester", e.target.value)}
              />
            </F>

            <F label="Session *">
              <Input
                value={v.session}
                onChange={(e) => set("session", e.target.value)}
                placeholder="Spring 2026"
              />
            </F>

            <F label="Internal obtained">
              <Input
                type="number"
                step="0.01"
                value={v.internal_obtained}
                onChange={(e) => set("internal_obtained", e.target.value)}
              />
            </F>

            <F label="Mid obtained">
              <Input
                type="number"
                step="0.01"
                value={v.mid_obtained}
                onChange={(e) => set("mid_obtained", e.target.value)}
              />
            </F>

            <F label="Final obtained">
              <Input
                type="number"
                step="0.01"
                value={v.final_obtained}
                onChange={(e) => set("final_obtained", e.target.value)}
              />
            </F>

            <F label="Entry date *">
              <Input
                type="date"
                value={v.entry_date}
                onChange={(e) => set("entry_date", e.target.value)}
              />
            </F>

            <div className="md:col-span-2">
              <Button
                type="submit"
                disabled={loading}
                className="bg-slate-950 text-white hover:bg-amber-500 hover:text-slate-950"
              >
                {loading ? "Saving..." : "Save Marks"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {result && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Total Obtained" value={result.total_obtained} />
          <Stat label="Grade" value={result.grade} highlight />
          <Stat label="Teacher ID" value={result.teacher_id} />
        </div>
      )}

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="space-y-4 pt-6">
          <div>
            <h2 className="text-lg font-black text-slate-950">Bulk Import Marks via CSV</h2>
            <p className="mt-1 text-sm text-slate-500">
              Upload a CSV to enter marks for multiple students. Only your assigned subjects are accepted.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-700">
            <p className="mb-2 font-semibold">Required CSV columns:</p>
            <p className="rounded border border-amber-100 bg-white p-2 font-mono text-xs">
              student_id, subject_id, semester, session, internal_obtained, mid_obtained, final_obtained
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Optional: <span className="font-mono">entry_date</span> defaults to today.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" onClick={downloadSampleCsv} className="gap-2">
              <FileText className="h-4 w-4" />
              Download Sample CSV
            </Button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleCsvUpload}
            />

            <Button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={csvLoading}
              className="gap-2 bg-slate-950 text-white hover:bg-amber-500 hover:text-slate-950"
            >
              <Upload className="h-4 w-4" />
              {csvLoading ? "Importing..." : "Upload CSV"}
            </Button>
          </div>

          {csvResult && (
            <div className="space-y-3">
              <div className="flex gap-4 text-sm font-medium">
                <span className="text-green-600">✓ {csvResult.success_count} saved</span>
                <span className="text-red-500">✗ {csvResult.error_count} failed</span>
                <span className="text-slate-500">Total: {csvResult.total_rows} rows</span>
              </div>

              <div className="max-h-72 overflow-y-auto rounded-xl border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-950 text-white">
                    <tr>
                      <th className="p-2 text-left">Row</th>
                      <th className="p-2 text-left">Student</th>
                      <th className="p-2 text-left">Subject</th>
                      <th className="p-2 text-left">Status</th>
                      <th className="p-2 text-left">Total / Error</th>
                    </tr>
                  </thead>

                  <tbody>
                    {csvResult.results.map((r) => (
                      <tr
                        key={r.row}
                        className={`border-b ${r.status === "error" ? "bg-red-50" : "bg-green-50"}`}
                      >
                        <td className="p-2 text-slate-500">{r.row}</td>
                        <td className="p-2">#{r.student_id}</td>
                        <td className="p-2">#{r.subject_id}</td>
                        <td className="p-2">
                          {r.status === "success" ? (
                            <span className="flex items-center gap-1 text-green-600">
                              <CheckCircle className="h-3.5 w-3.5" />
                              Success
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-red-500">
                              <XCircle className="h-3.5 w-3.5" />
                              Error
                            </span>
                          )}
                        </td>
                        <td className="p-2 text-xs">
                          {r.status === "success" ? (
                            <span className="font-semibold text-green-700">
                              {r.total} — Grade {r.grade}
                            </span>
                          ) : (
                            <span className="text-red-600">{r.error}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-950">Existing Marks</h2>
              <p className="text-sm text-slate-500">
                Edit or delete marks before transcript generation. Locked records cannot be changed.
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:items-end">
              <div className="w-full md:w-80">
                <Label className="mb-1.5 block text-slate-700">Search Marks</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    className="pl-9"
                    value={marksSearch}
                    onChange={(e) => setMarksSearch(e.target.value)}
                    placeholder="Student, reg no, subject, grade..."
                  />
                </div>
              </div>

              
            </div>
          </div>

          {marksLoading ? (
            <p className="text-sm text-slate-500">Loading marks...</p>
          ) : filteredMarks.length === 0 ? (
            <p className="text-sm text-slate-500">No marks found.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-950 text-white">
                  <tr>
                    <th className="p-3 text-left">ID</th>
                    <th className="p-3 text-left">Student</th>
                    <th className="p-3 text-left">Reg #</th>
                    <th className="p-3 text-left">Subject</th>
                    <th className="p-3 text-left">Sem</th>
                    <th className="p-3 text-left">Session</th>
                    <th className="p-3 text-right">Internal</th>
                    <th className="p-3 text-right">Mid</th>
                    <th className="p-3 text-right">Final</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3 text-right">Grade</th>
                    <th className="p-3 text-left">Status</th>
                    <th className="p-3 text-left">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredMarks.map((m) => (
                    <tr key={m.marks_id} className="border-b hover:bg-amber-50/70">
                      <td className="p-3 font-mono text-xs">{m.marks_id}</td>
                      <td className="p-3 font-medium text-slate-900">{m.student_name}</td>
                      <td className="p-3 font-mono text-xs">{m.registration_number}</td>
                      <td className="p-3">
                        <span className="font-mono text-xs font-semibold">{m.subject_code}</span>
                        <span> - {m.subject_name}</span>
                      </td>
                      <td className="p-3">{m.semester}</td>
                      <td className="p-3">{m.session}</td>
                      <td className="p-3 text-right">{m.internal_obtained}</td>
                      <td className="p-3 text-right">{m.mid_obtained}</td>
                      <td className="p-3 text-right">{m.final_obtained}</td>
                      <td className="p-3 text-right font-semibold">{m.total_obtained}</td>
                      <td className="p-3 text-right">
                        <span
                          className={
                            m.grade === "F"
                              ? "rounded-full bg-red-100 px-2 py-1 text-xs font-bold text-red-700"
                              : "rounded-full bg-green-100 px-2 py-1 text-xs font-bold text-green-700"
                          }
                        >
                          {m.grade}
                        </span>
                      </td>
                      <td className="p-3">
                        {m.is_locked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-1 text-xs font-bold text-red-700">
                            <Lock className="h-3 w-3" />
                            Locked
                          </span>
                        ) : (
                          <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-bold text-green-700">
                            Editable
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={m.is_locked}
                            onClick={() => startEdit(m)}
                          >
                            <Edit className="mr-1 h-3.5 w-3.5" />
                            Edit
                          </Button>

                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={m.is_locked}
                            onClick={() => deleteMarks(m)}
                          >
                            <Trash2 className="mr-1 h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="mb-1.5 block text-slate-700">{label}</Label>
      {children}
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: unknown;
  highlight?: boolean;
}) {
  return (
    <div
      className={
        highlight
          ? "rounded-3xl border bg-slate-950 p-5 text-white shadow-xl"
          : "rounded-3xl border border-white/60 bg-white/80 p-5 shadow-xl backdrop-blur-xl"
      }
    >
      <div className="text-xs opacity-80">{label}</div>
      <div className="mt-1 text-3xl font-black">
        {(value as React.ReactNode) ?? "—"}
      </div>
    </div>
  );
}
