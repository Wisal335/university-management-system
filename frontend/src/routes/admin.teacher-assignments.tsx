import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { Card, CardContent } from "@/components/ui/card";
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
import { toast } from "sonner";
import { Download, FileText, Upload } from "lucide-react";

export const Route = createFileRoute("/admin/teacher-assignments")({
  component: TAPage,
});

type TeacherAssignment = {
  assignment_id: number;
  teacher_name: string;
  subject_code: string;
  subject_name: string;
  semester: number;
  session: string;
  status: string;
};

type TeacherOption = {
  teacher_id: number;
  full_name: string;
  department: string;
};

type SubjectOption = {
  subject_id: number;
  subject_code: string;
  subject_name: string;
  semester: number;
  credit_hours: number;
};

type SessionOption = {
  session_id: number;
  session_name: string;
  label: string;
};

const initial = {
  teacher_id: "",
  subject_id: "",
  semester: "",
  session: "",
  assignment_date: "",
  status: "Active",
};

function TAPage() {
  const [v, setV] = useState(initial);
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [sessions, setSessions] = useState<SessionOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [csvLoading, setCsvLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof typeof initial, val: string) =>
    setV((p) => ({ ...p, [k]: val }));

  const teacherOptions = useMemo(
    () =>
      teachers.map((t) => ({
        value: String(t.teacher_id),
        label: t.full_name,
        subLabel: t.department,
      })),
    [teachers]
  );

  const subjectOptions = useMemo(
    () =>
      subjects.map((s) => ({
        value: String(s.subject_id),
        label: `${s.subject_code} - ${s.subject_name}`,
        subLabel: `Semester ${s.semester} | ${s.credit_hours} Credit Hours`,
      })),
    [subjects]
  );

  const filteredAssignments = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return assignments;

    return assignments.filter(
      (a) =>
        a.teacher_name?.toLowerCase().includes(q) ||
        a.subject_code?.toLowerCase().includes(q) ||
        a.subject_name?.toLowerCase().includes(q) ||
        a.session?.toLowerCase().includes(q) ||
        a.status?.toLowerCase().includes(q) ||
        String(a.semester).includes(q) ||
        String(a.assignment_id).includes(q)
    );
  }, [assignments, search]);


  const allFilteredSelected =
    filteredAssignments.length > 0 &&
    filteredAssignments.every((item) => selectedIds.includes(item.assignment_id));

  function toggleOne(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleAllFiltered() {
    const ids = filteredAssignments.map((item) => item.assignment_id);
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  }

  async function loadData() {
    setTableLoading(true);

    try {
      const [assRes, teacherRes, subjectRes, sessionRes] = await Promise.all([
        api.get("/academic/teacher-assignments"),
        api.get("/academic/dropdown/teachers"),
        api.get("/academic/dropdown/subjects"),
        api.get("/academic/sessions"),
      ]);

      setAssignments(assRes.data ?? []);
      setSelectedIds([]);
      setTeachers(teacherRes.data ?? []);
      setSubjects(subjectRes.data ?? []);
      setSessions(sessionRes.data ?? []);
    } catch (err) {
      showError(err);
    } finally {
      setTableLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleSubjectChange(subjectId: string) {
    const subject = subjects.find((s) => String(s.subject_id) === subjectId);

    setV((p) => ({
      ...p,
      subject_id: subjectId,
      semester: subject ? String(subject.semester) : "",
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!v.teacher_id || !v.subject_id || !v.semester || !v.session || !v.assignment_date) {
      toast.error("Please fill all required fields");
      return;
    }

    setLoading(true);

    try {
      await api.post("/academic/teacher-assignments", {
        teacher_id: Number(v.teacher_id),
        subject_id: Number(v.subject_id),
        semester: Number(v.semester),
        session: v.session,
        assignment_date: v.assignment_date,
        status: v.status,
      });

      toast.success("Teacher assigned successfully");
      setV(initial);
      await loadData();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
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

    try {
      const formData = new FormData();
      formData.append("file", file);

      await api.post("/admin/import/teacher-assignments", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Teacher assignments imported successfully");
      await loadData();
    } catch (err) {
      showError(err);
    } finally {
      setCsvLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function downloadSampleCsv() {
    const headers =
      "teacher_id,subject_id,semester,session,assignment_date,status";
    const sample = [
      "1,1,1,Spring 2026,2026-02-01,Active",
      "2,2,1,Spring 2026,2026-02-01,Active",
    ].join("\n");

    const blob = new Blob([headers + "\n" + sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "teacher_assignments_sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportTeacherAssignments() {
    try {
      const res = await api.get("/admin/export/teacher-assignments", {
        responseType: "blob",
      });

      const blob = new Blob([res.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "teacher_assignments_export.csv";
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Teacher assignments exported successfully");
    } catch (err) {
      showError(err);
    }
  }

  async function deactivateAssignment(assignmentId: number) {
    if (!window.confirm("Deactivate this teacher assignment?")) return;

    try {
      await api.patch(`/academic/teacher-assignments/${assignmentId}/deactivate`);
      toast.success("Teacher assignment deactivated successfully");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function activateAssignment(assignmentId: number) {
    try {
      await api.patch(`/academic/teacher-assignments/${assignmentId}/activate`);
      toast.success("Teacher assignment activated successfully");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function deleteAssignment(assignmentId: number) {
    if (!window.confirm("Delete this teacher assignment permanently?")) return;

    try {
      await api.delete(`/academic/teacher-assignments/${assignmentId}`);
      toast.success("Teacher assignment deleted successfully");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }


async function bulkAction(action: "activate" | "deactivate" | "delete") {
  if (selectedIds.length === 0) {
    toast.error("Select at least one teacher assignment");
    return;
  }

  if (action === "delete" && !window.confirm("Delete selected teacher assignment records permanently?")) return;
  if (action === "deactivate" && !window.confirm("Deactivate selected teacher assignment records?")) return;

  try {
    for (const id of selectedIds) {
      if (action === "activate") await api.patch(`/academic/teacher-assignments/${id}/activate`);
      if (action === "deactivate") await api.patch(`/academic/teacher-assignments/${id}/deactivate`);
      if (action === "delete") await api.delete(`/academic/teacher-assignments/${id}`);
    }
    toast.success("Bulk action completed");
    await loadData();
  } catch (err) {
    showError(err);
  }
}

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teacher Assignments"
        description="Assign teachers to subjects, import/export CSV, and manage assignments."
      />

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <form onSubmit={submit} className="space-y-6">
            <h3 className="text-sm font-black uppercase tracking-wide text-amber-600">
              Assignment Details
            </h3>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Teacher *">
                <SearchableSelect
                  value={v.teacher_id}
                  onChange={(x) => set("teacher_id", x)}
                  options={teacherOptions}
                  placeholder="Search teacher by name or department"
                />
              </Field>

              <Field label="Subject *">
                <SearchableSelect
                  value={v.subject_id}
                  onChange={handleSubjectChange}
                  options={subjectOptions}
                  placeholder="Search subject by code or name"
                />
              </Field>

              <Field label="Semester">
                <Input
                  type="number"
                  value={v.semester}
                  readOnly
                  placeholder="Auto-filled from subject"
                  className="bg-slate-100"
                />
              </Field>

              <Field label="Session *">
                <Select value={v.session} onValueChange={(x) => set("session", x)}>
                  <SelectTrigger>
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
              </Field>

              <Field label="Assignment Date *">
                <Input
                  type="date"
                  value={v.assignment_date}
                  onChange={(e) => set("assignment_date", e.target.value)}
                />
              </Field>

              <Field label="Status">
                <Select value={v.status} onValueChange={(x) => set("status", x)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="bg-slate-950 text-white hover:bg-amber-500 hover:text-slate-950"
            >
              {loading ? "Assigning..." : "Assign Teacher"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="space-y-4 pt-6">
          <div>
            <h2 className="text-xl font-black text-slate-950">CSV Tools</h2>
            <p className="text-sm text-slate-500">
              Import teacher assignments in bulk or export assignment records.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-700">
            <p className="mb-2 font-semibold">CSV columns:</p>
            <p className="rounded border border-amber-100 bg-white p-2 font-mono text-xs">
              teacher_id, subject_id, semester, session, assignment_date, status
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
              {csvLoading ? "Importing..." : "Import CSV"}
            </Button>

            <Button type="button" variant="secondary" onClick={exportTeacherAssignments} className="gap-2">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-950">
                Existing Teacher Assignments
              </h2>
              <p className="text-sm text-slate-500">
                Search, export, activate, deactivate, or delete teacher assignments.
              </p>
            </div>

            <div className="w-full md:w-96">
              <Label className="mb-1.5 block text-slate-700">Search</Label>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assignment..."
              />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => bulkAction("activate")}>
              Activate Selected
            </Button>
            <Button size="sm" variant="secondary" onClick={() => bulkAction("deactivate")}>
              Deactivate Selected
            </Button>
            <Button size="sm" variant="destructive" onClick={() => bulkAction("delete")}>
              Delete Selected
            </Button>
            <span className="text-sm text-slate-500">Selected: {selectedIds.length}</span>
          </div>

          {tableLoading ? (
            <p className="text-sm text-slate-500">Loading assignments...</p>
          ) : filteredAssignments.length === 0 ? (
            <p className="text-sm text-slate-500">No teacher assignments found.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-950 text-white">
                  <tr>
                    <th className="p-3 text-left">
                      <input type="checkbox" checked={allFilteredSelected} onChange={toggleAllFiltered} />
                    </th>
                    <th className="p-3 text-left">ID</th>
                    <th className="p-3 text-left">Teacher</th>
                    <th className="p-3 text-left">Subject</th>
                    <th className="p-3 text-left">Semester</th>
                    <th className="p-3 text-left">Session</th>
                    <th className="p-3 text-left">Status</th>
                    <th className="p-3 text-left">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAssignments.map((a) => (
                    <tr key={a.assignment_id} className="border-b hover:bg-amber-50/70">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(a.assignment_id)}
                          onChange={() => toggleOne(a.assignment_id)}
                        />
                      </td>
                      <td className="p-3 font-semibold">{a.assignment_id}</td>
                      <td className="p-3">{a.teacher_name}</td>
                      <td className="p-3">
                        {a.subject_code} - {a.subject_name}
                      </td>
                      <td className="p-3">{a.semester}</td>
                      <td className="p-3">{a.session}</td>
                      <td className="p-3">
                        <span
                          className={
                            a.status === "Active"
                              ? "rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700"
                              : "rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                          }
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="table-actions">
                        {a.status === "Inactive" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => activateAssignment(a.assignment_id)}
                          >
                            Activate
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => deactivateAssignment(a.assignment_id)}
                          >
                            Deactivate
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="destructive"
                          className="delete-btn"
                          onClick={() => deleteAssignment(a.assignment_id)}
                        >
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

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label className="mb-1.5 block text-slate-700">{label}</Label>
      {children}
    </div>
  );
}