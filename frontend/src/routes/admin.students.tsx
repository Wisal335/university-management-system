import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Upload, CheckCircle, XCircle, FileText, Download } from "lucide-react";

export const Route = createFileRoute("/admin/students")({
  component: StudentsPage,
});

type Student = {
  student_id: number;
  user_id: number;
  full_name: string;
  email: string;
  registration_number: string;
  department: string;
  current_semester: number;
  admission_date: string;
  status: string;
};

type Department = {
  department_id: number;
  department_name: string;
  department_code: string;
  label: string;
};

type ImportRow = {
  row: number;
  name: string;
  status: "success" | "error";
  student_id?: number;
  registration_number?: string;
  error?: string;
};

type ImportResult = {
  message: string;
  total_rows: number;
  success_count: number;
  error_count: number;
  results: ImportRow[];
};

const initial = {
  username: "",
  password: "",
  full_name: "",
  email: "",
  phone: "",
  address: "",
  gender: "",
  date_of_birth: "",
  status: "Active",
  department: "",
  current_semester: "1",
  admission_date: "",
};

function StudentsPage() {
  const [v, setV] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);

  const [csvLoading, setCsvLoading] = useState(false);
  const [csvResult, setCsvResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof typeof initial, val: string) =>
    setV((p) => ({ ...p, [k]: val }));

  const departmentOptions = useMemo(
    () =>
      departments.map((d) => ({
        value: d.department_name,
        label: d.department_name,
        subLabel: `Code: ${d.department_code}`,
      })),
    [departments]
  );

  const filteredStudents = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return students;

    return students.filter(
      (s) =>
        s.full_name?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q) ||
        s.registration_number?.toLowerCase().includes(q) ||
        s.department?.toLowerCase().includes(q) ||
        s.status?.toLowerCase().includes(q) ||
        String(s.student_id).includes(q)
    );
  }, [students, search]);

  const selectedUserIds = useMemo(() => {
    return students
      .filter((s) => selected.includes(s.student_id))
      .map((s) => s.user_id);
  }, [students, selected]);

  async function loadData() {
    setTableLoading(true);
    try {
      const [studentsRes, departmentsRes] = await Promise.all([
        api.get("/admin/students"),
        api.get("/setup/departments/active"),
      ]);

      setStudents(studentsRes.data ?? []);
      setDepartments(departmentsRes.data ?? []);
      setSelected([]);
    } catch (err) {
      showError(err);
    } finally {
      setTableLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function toggleOne(studentId: number) {
    setSelected((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  }

  function toggleAll() {
    const filteredIds = filteredStudents.map((s) => s.student_id);
    const allFilteredSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selected.includes(id));

    if (allFilteredSelected) {
      setSelected((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    const required = [
      "username",
      "full_name",
      "email",
      "department",
      "date_of_birth",
      "admission_date",
    ] as const;

    for (const r of required) {
      if (!v[r]) {
        toast.error(`${r.replace("_", " ")} is required`);
        return;
      }
    }

    setLoading(true);

    try {
      const user: Record<string, string> = {
        username: v.username,
        full_name: v.full_name,
        email: v.email,
        phone: v.phone,
        address: v.address,
        gender: v.gender,
        date_of_birth: v.date_of_birth,
        role: "Student",
        status: v.status,
      };

      if (v.password) user.password = v.password;

      const res = await api.post("/admin/students", {
        user,
        department: v.department,
        current_semester: Number(v.current_semester) || 1,
        admission_date: v.admission_date,
      });

      toast.success(
        `Student created. Reg No: ${res.data?.registration_number ?? "Generated"}`
      );

      setV(initial);
      await loadData();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  async function deactivateStudent(studentId: number) {
    if (!window.confirm("Deactivate this student?")) return;

    try {
      await api.patch(`/admin/students/${studentId}/deactivate`);
      toast.success("Student deactivated successfully");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function activateStudent(studentId: number) {
    try {
      await api.patch(`/admin/students/${studentId}/activate`);
      toast.success("Student activated successfully");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function deleteStudent(studentId: number) {
    if (!window.confirm("Delete this student permanently?")) return;

    try {
      await api.delete(`/admin/students/${studentId}`);
      toast.success("Student deleted successfully");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function bulkActivate() {
    if (selectedUserIds.length === 0) {
      toast.error("Select at least one student");
      return;
    }

    try {
      await api.post("/admin/users/bulk-activate", {
        user_ids: selectedUserIds,
      });
      toast.success("Selected students activated");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function bulkDeactivate() {
    if (selectedUserIds.length === 0) {
      toast.error("Select at least one student");
      return;
    }

    try {
      await api.post("/admin/users/bulk-deactivate", {
        user_ids: selectedUserIds,
      });
      toast.success("Selected students deactivated");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function bulkDelete() {
    if (selectedUserIds.length === 0) {
      toast.error("Select at least one student");
      return;
    }

    if (!window.confirm("Delete selected students permanently?")) return;

    try {
      await api.post("/admin/users/bulk-delete", {
        user_ids: selectedUserIds,
      });
      toast.success("Selected students deleted");
      await loadData();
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

      const res = await api.post<ImportResult>(
        "/admin/import/students",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      setCsvResult(res.data);

      if (res.data.success_count > 0) {
        toast.success(`${res.data.success_count} student(s) imported successfully`);
        await loadData();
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
      "full_name,email,username,phone,address,gender,date_of_birth,department,current_semester,admission_date,password,status";

    const sample = [
      "Ali Hassan,ali@example.com,ali123,03001234567,Lahore,Male,2000-05-15,Computer Science,1,2024-09-01,,Active",
      "Sara Khan,sara@example.com,sara456,03111234567,Karachi,Female,2001-03-20,Software Engineering,1,2024-09-01,,Active",
    ].join("\n");

    const blob = new Blob([headers + "\n" + sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "students_sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportStudents() {
    try {
      const res = await api.get("/admin/export/students", {
        responseType: "blob",
      });

      const blob = new Blob([res.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "students_export.csv";
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Students exported successfully");
    } catch (err) {
      showError(err);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        description="Create, import, export, activate, deactivate, and delete students."
      />

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <form onSubmit={submit} className="space-y-6">
            <Section title="User Information">
              <Grid>
                <Field label="Username *">
                  <Input
                    value={v.username}
                    onChange={(e) => set("username", e.target.value)}
                  />
                </Field>

                <Field label="Password" helper="Optional — auto-generated if blank">
                  <Input
                    type="password"
                    value={v.password}
                    onChange={(e) => set("password", e.target.value)}
                  />
                </Field>

                <Field label="Full name *">
                  <Input
                    value={v.full_name}
                    onChange={(e) => set("full_name", e.target.value)}
                  />
                </Field>

                <Field label="Email *">
                  <Input
                    type="email"
                    value={v.email}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </Field>

                <Field label="Phone">
                  <Input
                    value={v.phone}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </Field>

                <Field label="Date of birth *">
                  <Input
                    type="date"
                    value={v.date_of_birth}
                    onChange={(e) => set("date_of_birth", e.target.value)}
                  />
                </Field>

                <Field label="Gender">
                  <Select value={v.gender} onValueChange={(x) => set("gender", x)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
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

                <Field label="Address" full>
                  <Textarea
                    value={v.address}
                    onChange={(e) => set("address", e.target.value)}
                  />
                </Field>
              </Grid>
            </Section>

            <Section title="Student Details">
              <Grid>
                <Field label="Department *">
                  <SearchableSelect
                    value={v.department}
                    onChange={(x) => set("department", x)}
                    options={departmentOptions}
                    placeholder="Search department"
                  />
                </Field>

                <Field label="Current semester">
                  <Input
                    type="number"
                    min={1}
                    max={8}
                    value={v.current_semester}
                    onChange={(e) => set("current_semester", e.target.value)}
                  />
                </Field>

                <Field label="Admission date *">
                  <Input
                    type="date"
                    value={v.admission_date}
                    onChange={(e) => set("admission_date", e.target.value)}
                  />
                </Field>

                <Field label="Registration number">
                  <Input disabled value="Auto-generated by system" />
                </Field>
              </Grid>
            </Section>

            <Button
              type="submit"
              disabled={loading}
              className="bg-slate-950 text-white hover:bg-amber-500 hover:text-slate-950"
            >
              {loading ? "Creating..." : "Create Student"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="space-y-4 pt-6">
          <div>
            <h2 className="text-xl font-black text-slate-950">CSV Tools</h2>
            <p className="text-sm text-slate-500">
              Import students from CSV or export all student records.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-700">
            <p className="mb-2 font-semibold">CSV columns:</p>
            <p className="rounded border border-amber-100 bg-white p-2 font-mono text-xs">
              full_name, email, username, phone, address, gender, date_of_birth,
              department, current_semester, admission_date, password, status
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

            <Button type="button" variant="secondary" onClick={exportStudents} className="gap-2">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>

          {csvResult && (
            <div className="space-y-3">
              <div className="flex gap-4 text-sm font-medium">
                <span className="text-green-600">✓ {csvResult.success_count} added</span>
                <span className="text-red-500">✗ {csvResult.error_count} failed</span>
                <span className="text-slate-500">Total: {csvResult.total_rows} rows</span>
              </div>

              <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-950 text-white">
                    <tr>
                      <th className="p-2 text-left">Row</th>
                      <th className="p-2 text-left">Name</th>
                      <th className="p-2 text-left">Status</th>
                      <th className="p-2 text-left">Reg # / Error</th>
                    </tr>
                  </thead>

                  <tbody>
                    {csvResult.results.map((r) => (
                      <tr
                        key={r.row}
                        className={`border-b ${r.status === "error" ? "bg-red-50" : "bg-green-50"}`}
                      >
                        <td className="p-2 text-slate-500">{r.row}</td>
                        <td className="p-2 font-medium">{r.name}</td>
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
                            <span className="font-mono text-green-700">
                              {r.registration_number}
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
              <h2 className="text-xl font-black text-slate-950">Existing Students</h2>
              <p className="text-sm text-slate-500">
                Search, select, activate, deactivate, delete, or export students.
              </p>
            </div>

            <div className="w-full md:w-96">
              <Label className="mb-1.5 block text-slate-700">Search</Label>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student..."
              />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-500">
              Showing <span className="font-bold text-slate-950">{filteredStudents.length}</span> of{" "}
              <span className="font-bold text-slate-950">{students.length}</span> students. Selected{" "}
              <span className="font-bold text-slate-950">{selected.length}</span>.
            </div>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={bulkActivate}>
                Activate Selected
              </Button>

              <Button size="sm" variant="secondary" onClick={bulkDeactivate}>
                Deactivate Selected
              </Button>

              <Button size="sm" variant="destructive" onClick={bulkDelete}>
                Delete Selected
              </Button>
            </div>
          </div>

          {tableLoading ? (
            <p className="text-sm text-slate-500">Loading students...</p>
          ) : filteredStudents.length === 0 ? (
            <p className="text-sm text-slate-500">No students found.</p>
          ) : (
            <div className="rounded-2xl border border-slate-200">
              <table className="w-full table-fixed text-xs">
                <thead className="bg-slate-950 text-white">
                  <tr>
                    <th className="w-[4%] p-2 text-left">
                      <input
                        type="checkbox"
                        checked={
                          filteredStudents.length > 0 &&
                          filteredStudents.every((s) => selected.includes(s.student_id))
                        }
                        onChange={toggleAll}
                      />
                    </th>
                    <th className="w-[5%] p-2 text-left">ID</th>
                    <th className="w-[13%] p-2 text-left">Name</th>
                    <th className="w-[18%] p-2 text-left">Email</th>
                    <th className="w-[12%] p-2 text-left">Reg No</th>
                    <th className="w-[14%] p-2 text-left">Department</th>
                    <th className="w-[7%] p-2 text-left">Sem</th>
                    <th className="w-[11%] p-2 text-left">Admission</th>
                    <th className="w-[8%] p-2 text-left">Status</th>
                    <th className="w-[13%] p-2 text-left">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((s) => (
                    <tr key={s.student_id} className="border-b hover:bg-amber-50/70">
                      <td className="p-2">
                        <input
                          type="checkbox"
                          checked={selected.includes(s.student_id)}
                          onChange={() => toggleOne(s.student_id)}
                        />
                      </td>
                      <td className="p-2 font-semibold">{s.student_id}</td>
                      <td className="p-2 font-medium text-slate-900"><div className="truncate" title={s.full_name}>{s.full_name}</div></td>
                      <td className="p-2">{s.email}</td>
                      <td className="p-2 font-mono text-[11px] font-semibold">
                        <div className="truncate" title={s.registration_number}>{s.registration_number}</div>
                      </td>
                      <td className="p-2">{s.department}</td>
                      <td className="p-2">{s.current_semester}</td>
                      <td className="p-2">{s.admission_date}</td>
                      <td className="p-2">
                        <span
                          className={
                            s.status === "Active"
                              ? "rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700"
                              : "rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                          }
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="p-2">
                        <div className="flex flex-wrap items-center gap-1">
                        {s.status === "Inactive" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[11px] bg-green-600 text-white hover:bg-green-700"
                            onClick={() => activateStudent(s.student_id)}
                          >
                            Activate
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => deactivateStudent(s.student_id)}
                          >
                            Deactivate
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => deleteStudent(s.student_id)}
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

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-amber-600">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 md:grid-cols-2">{children}</div>;
}

function Field({
  label,
  children,
  full,
  helper,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
  helper?: string;
}) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <Label className="mb-1.5 block text-slate-700">{label}</Label>
      {children}
      {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
    </div>
  );
}