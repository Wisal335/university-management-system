import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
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

export const Route = createFileRoute("/admin/teachers")({
  component: TeachersPage,
});

type Teacher = {
  teacher_id: number;
  user_id: number;
  full_name: string;
  email: string;
  department: string;
  qualification: string;
  joining_date: string;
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
  teacher_id?: number;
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
  qualification: "",
  joining_date: "",
};

function TeachersPage() {
  const [v, setV] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);

  const [csvLoading, setCsvLoading] = useState(false);
  const [csvResult, setCsvResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof typeof initial, val: string) =>
    setV((p) => ({ ...p, [k]: val }));

  async function loadData() {
    setTableLoading(true);
    try {
      const [teachersRes, departmentsRes] = await Promise.all([
        api.get("/admin/teachers"),
        api.get("/setup/departments/active"),
      ]);
      setTeachers(teachersRes.data ?? []);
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

  const filteredTeachers = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.full_name?.toLowerCase().includes(q) ||
        t.email?.toLowerCase().includes(q) ||
        t.department?.toLowerCase().includes(q) ||
        t.qualification?.toLowerCase().includes(q) ||
        String(t.teacher_id).includes(q) ||
        t.status?.toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const selectedUserIds = useMemo(() => {
    return teachers
      .filter((t) => selected.includes(t.teacher_id))
      .map((t) => t.user_id);
  }, [teachers, selected]);

  function toggleOne(teacherId: number) {
    setSelected((prev) =>
      prev.includes(teacherId)
        ? prev.filter((id) => id !== teacherId)
        : [...prev, teacherId]
    );
  }

  function toggleAll() {
    if (selected.length === filteredTeachers.length) {
      setSelected([]);
    } else {
      setSelected(filteredTeachers.map((t) => t.teacher_id));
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
      "joining_date",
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
        role: "Teacher",
        status: v.status,
      };

      if (v.password) user.password = v.password;

      await api.post("/admin/teachers", {
        user,
        department: v.department,
        qualification: v.qualification,
        joining_date: v.joining_date,
      });

      toast.success(
        v.password
          ? "Teacher created successfully"
          : "Teacher created. Credentials sent by email."
      );

      setV(initial);
      await loadData();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  async function deactivateTeacher(teacherId: number) {
    if (!window.confirm("Deactivate this teacher?")) return;
    try {
      await api.patch(`/admin/teachers/${teacherId}/deactivate`);
      toast.success("Teacher deactivated successfully");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function activateTeacher(teacherId: number) {
    try {
      await api.patch(`/admin/teachers/${teacherId}/activate`);
      toast.success("Teacher activated successfully");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function deleteTeacher(teacherId: number) {
    if (!window.confirm("Delete this teacher permanently?")) return;
    try {
      await api.delete(`/admin/teachers/${teacherId}`);
      toast.success("Teacher deleted successfully");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function bulkActivate() {
    if (selectedUserIds.length === 0) {
      toast.error("Select at least one teacher");
      return;
    }

    try {
      await api.post("/admin/users/bulk-activate", {
        user_ids: selectedUserIds,
      });
      toast.success("Selected teachers activated");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function bulkDeactivate() {
    if (selectedUserIds.length === 0) {
      toast.error("Select at least one teacher");
      return;
    }

    try {
      await api.post("/admin/users/bulk-deactivate", {
        user_ids: selectedUserIds,
      });
      toast.success("Selected teachers deactivated");
      await loadData();
    } catch (err) {
      showError(err);
    }
  }

  async function bulkDelete() {
    if (selectedUserIds.length === 0) {
      toast.error("Select at least one teacher");
      return;
    }

    if (!window.confirm("Delete selected teachers permanently?")) return;

    try {
      await api.post("/admin/users/bulk-delete", {
        user_ids: selectedUserIds,
      });
      toast.success("Selected teachers deleted");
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
        "/admin/import/teachers",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      setCsvResult(res.data);

      if (res.data.success_count > 0) {
        toast.success(`${res.data.success_count} teacher(s) imported`);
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
      "full_name,email,username,phone,address,gender,date_of_birth,department,qualification,joining_date,password,status";

    const sample = [
      "Dr. Ahmed Ali,ahmed@example.com,ahmed123,03001234567,Lahore,Male,1980-05-15,Computer Science,PhD,2020-01-15,,Active",
      "Ms. Fatima Khan,fatima@example.com,fatima456,03111234567,Islamabad,Female,1985-03-20,Software Engineering,MS,2019-06-01,,Active",
    ].join("\n");

    const blob = new Blob([headers + "\n" + sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "teachers_sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportTeachers() {
    try {
      const res = await api.get("/admin/export/teachers", {
        responseType: "blob",
      });

      const blob = new Blob([res.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "teachers_export.csv";
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Teachers exported successfully");
    } catch (err) {
      showError(err);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teachers"
        description="Create, import, export, activate, deactivate, and delete teachers."
      />

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <form onSubmit={submit} className="space-y-6">
            <div>
              <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-amber-600">
                User Information
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <F label="Username *">
                  <Input value={v.username} onChange={(e) => set("username", e.target.value)} />
                </F>

                <F label="Password" helper="Optional — auto-generated if blank">
                  <Input type="password" value={v.password} onChange={(e) => set("password", e.target.value)} />
                </F>

                <F label="Full name *">
                  <Input value={v.full_name} onChange={(e) => set("full_name", e.target.value)} />
                </F>

                <F label="Email *">
                  <Input type="email" value={v.email} onChange={(e) => set("email", e.target.value)} />
                </F>

                <F label="Phone">
                  <Input value={v.phone} onChange={(e) => set("phone", e.target.value)} />
                </F>

                <F label="Date of birth *">
                  <Input type="date" value={v.date_of_birth} onChange={(e) => set("date_of_birth", e.target.value)} />
                </F>

                <F label="Gender">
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
                </F>

                <F label="Status">
                  <Select value={v.status} onValueChange={(x) => set("status", x)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </F>

                <F label="Address" full>
                  <Textarea value={v.address} onChange={(e) => set("address", e.target.value)} />
                </F>
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-amber-600">
                Teacher Details
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <F label="Department *">
                  <Select value={v.department} onValueChange={(x) => set("department", x)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((d) => (
                        <SelectItem key={d.department_id} value={d.department_name}>
                          {d.department_name} ({d.department_code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </F>

                <F label="Qualification">
                  <Input value={v.qualification} onChange={(e) => set("qualification", e.target.value)} />
                </F>

                <F label="Joining date *">
                  <Input type="date" value={v.joining_date} onChange={(e) => set("joining_date", e.target.value)} />
                </F>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="bg-slate-950 text-white hover:bg-amber-500 hover:text-slate-950"
            >
              {loading ? "Creating..." : "Create Teacher"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="space-y-4 pt-6">
          <div>
            <h2 className="text-xl font-black text-slate-950">CSV Tools</h2>
            <p className="text-sm text-slate-500">
              Import teachers from CSV or export all teacher records.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-700">
            <p className="mb-2 font-semibold">CSV columns:</p>
            <p className="rounded border border-amber-100 bg-white p-2 font-mono text-xs">
              full_name, email, username, phone, address, gender, date_of_birth, department, qualification, joining_date, password, status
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

            <Button type="button" variant="secondary" onClick={exportTeachers} className="gap-2">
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
                      <th className="p-2 text-left">Teacher ID / Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {csvResult.results.map((r) => (
                      <tr key={r.row} className={`border-b ${r.status === "error" ? "bg-red-50" : "bg-green-50"}`}>
                        <td className="p-2">{r.row}</td>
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
                            <span className="font-mono text-green-700">ID: {r.teacher_id}</span>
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
              <h2 className="text-xl font-black text-slate-950">Existing Teachers</h2>
              <p className="text-sm text-slate-500">
                Search, select, activate, deactivate, delete, or export teachers.
              </p>
            </div>

            <div className="w-full md:w-80">
              <Label className="mb-1.5 block text-slate-700">Search</Label>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search teacher..."
              />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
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

          {tableLoading ? (
            <p className="text-sm text-slate-500">Loading teachers...</p>
          ) : filteredTeachers.length === 0 ? (
            <p className="text-sm text-slate-500">No teachers found.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-950 text-white">
                  <tr>
                    <th className="p-3 text-left">
                      <input
                        type="checkbox"
                        checked={filteredTeachers.length > 0 && selected.length === filteredTeachers.length}
                        onChange={toggleAll}
                      />
                    </th>
                    <th className="p-3 text-left">ID</th>
                    <th className="p-3 text-left">Name</th>
                    <th className="p-3 text-left">Email</th>
                    <th className="p-3 text-left">Department</th>
                    <th className="p-3 text-left">Qualification</th>
                    <th className="p-3 text-left">Joining Date</th>
                    <th className="p-3 text-left">Status</th>
                    <th className="p-3 text-left">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTeachers.map((t) => (
                    <tr key={t.teacher_id} className="border-b hover:bg-amber-50/70">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selected.includes(t.teacher_id)}
                          onChange={() => toggleOne(t.teacher_id)}
                        />
                      </td>
                      <td className="p-3 font-semibold">{t.teacher_id}</td>
                      <td className="p-3 font-medium text-slate-900">{t.full_name}</td>
                      <td className="p-3">{t.email}</td>
                      <td className="p-3">{t.department}</td>
                      <td className="p-3">{t.qualification || "—"}</td>
                      <td className="p-3">{t.joining_date}</td>
                      <td className="p-3">
                        <span
                          className={
                            t.status === "Active"
                              ? "rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700"
                              : "rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                          }
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="p-3">
                      <div className="flex min-w-[170px] items-center gap-2">
                        {t.status === "Inactive" ? (
                          <Button size="sm" variant="outline" onClick={() => activateTeacher(t.teacher_id)}>
                            Activate
                          </Button>
                        ) : (
                          <Button size="sm" variant="secondary" onClick={() => deactivateTeacher(t.teacher_id)}>
                            Deactivate
                          </Button>
                        )}

                        <Button size="sm" variant="destructive" onClick={() => deleteTeacher(t.teacher_id)}>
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

function F({
  label,
  helper,
  full,
  children,
}: {
  label: string;
  helper?: string;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <Label className="mb-1.5 block text-slate-700">{label}</Label>
      {children}
      {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
    </div>
  );
}