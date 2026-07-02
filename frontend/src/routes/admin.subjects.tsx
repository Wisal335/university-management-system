import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { ResourceForm, type Field } from "@/components/ResourceForm";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Download, FileText, Upload } from "lucide-react";

export const Route = createFileRoute("/admin/subjects")({
  component: SubjectsPage,
});

type Subject = {
  subject_id: number;
  subject_code: string;
  subject_name: string;
  credit_hours: number;
  semester: number;
  internal_total: number;
  mid_total: number;
  final_total: number;
  total_marks: number;
  status: string;
};

const fields: Field[] = [
  { name: "subject_code", label: "Subject code", required: true },
  { name: "subject_name", label: "Subject name", required: true },
  {
    name: "credit_hours",
    label: "Credit hours",
    type: "number",
    required: true,
    defaultValue: 3,
  },
  {
    name: "semester",
    label: "Semester",
    type: "number",
    required: true,
    defaultValue: 1,
  },
  {
    name: "internal_total",
    label: "Internal total",
    type: "number",
    defaultValue: 20,
  },
  {
    name: "mid_total",
    label: "Mid total",
    type: "number",
    defaultValue: 30,
  },
  {
    name: "final_total",
    label: "Final total",
    type: "number",
    defaultValue: 50,
  },
  {
    name: "total_marks",
    label: "Total marks",
    type: "number",
    defaultValue: 100,
  },
  { name: "description", label: "Description", type: "textarea" },
  {
    name: "status",
    label: "Status",
    type: "select",
    defaultValue: "Active",
    options: [
      { value: "Active", label: "Active" },
      { value: "Inactive", label: "Inactive" },
    ],
  },
];

function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [csvLoading, setCsvLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredSubjects = useMemo(() => {
    const q = search.toLowerCase().trim();

    if (!q) return subjects;

    return subjects.filter(
      (s) =>
        s.subject_code?.toLowerCase().includes(q) ||
        s.subject_name?.toLowerCase().includes(q) ||
        String(s.subject_id).includes(q) ||
        String(s.semester).includes(q) ||
        s.status?.toLowerCase().includes(q)
    );
  }, [subjects, search]);

  const selectedFilteredCount = useMemo(() => {
    const filteredIds = filteredSubjects.map((s) => s.subject_id);
    return selectedIds.filter((id) => filteredIds.includes(id)).length;
  }, [selectedIds, filteredSubjects]);

  async function fetchSubjects() {
    setLoading(true);

    try {
      const res = await api.get("/admin/subjects");
      setSubjects(res.data ?? []);
      setSelectedIds([]);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSubjects();
  }, []);

  function toggleSelected(subjectId: number) {
    setSelectedIds((prev) =>
      prev.includes(subjectId)
        ? prev.filter((id) => id !== subjectId)
        : [...prev, subjectId]
    );
  }

  function toggleAllFiltered() {
    if (filteredSubjects.length === 0) return;

    const filteredIds = filteredSubjects.map((s) => s.subject_id);
    const allFilteredSelected = filteredIds.every((id) =>
      selectedIds.includes(id)
    );

    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  }

  async function deactivateSubject(subjectId: number) {
    if (!window.confirm("Are you sure you want to deactivate this subject?")) {
      return;
    }

    try {
      await api.patch(`/admin/subjects/${subjectId}/deactivate`);
      toast.success("Subject deactivated successfully");
      await fetchSubjects();
    } catch (err) {
      showError(err);
    }
  }

  async function activateSubject(subjectId: number) {
    try {
      await api.patch(`/admin/subjects/${subjectId}/activate`);
      toast.success("Subject activated successfully");
      await fetchSubjects();
    } catch (err) {
      showError(err);
    }
  }

  async function deleteSubject(subjectId: number) {
    const ok = window.confirm(
      "Are you sure you want to permanently delete this subject? Related enrollments, assignments, and marks may also be affected."
    );

    if (!ok) return;

    try {
      await api.delete(`/admin/subjects/${subjectId}`);
      toast.success("Subject deleted permanently");
      await fetchSubjects();
    } catch (err) {
      showError(err);
    }
  }

  async function bulkActivateSelected() {
    if (selectedIds.length === 0) {
      toast.error("Select at least one subject");
      return;
    }

    setBulkLoading(true);

    try {
      await Promise.all(
        selectedIds.map((id) => api.patch(`/admin/subjects/${id}/activate`))
      );
      toast.success(`${selectedIds.length} subject(s) activated`);
      await fetchSubjects();
    } catch (err) {
      showError(err);
    } finally {
      setBulkLoading(false);
    }
  }

  async function bulkDeactivateSelected() {
    if (selectedIds.length === 0) {
      toast.error("Select at least one subject");
      return;
    }

    if (!window.confirm(`Deactivate ${selectedIds.length} selected subject(s)?`)) {
      return;
    }

    setBulkLoading(true);

    try {
      await Promise.all(
        selectedIds.map((id) => api.patch(`/admin/subjects/${id}/deactivate`))
      );
      toast.success(`${selectedIds.length} subject(s) deactivated`);
      await fetchSubjects();
    } catch (err) {
      showError(err);
    } finally {
      setBulkLoading(false);
    }
  }

  async function bulkDeleteSelected() {
    if (selectedIds.length === 0) {
      toast.error("Select at least one subject");
      return;
    }

    const ok = window.confirm(
      `Permanently delete ${selectedIds.length} selected subject(s)? Related enrollments, assignments, and marks may also be affected.`
    );

    if (!ok) return;

    setBulkLoading(true);

    try {
      await Promise.all(
        selectedIds.map((id) => api.delete(`/admin/subjects/${id}`))
      );
      toast.success(`${selectedIds.length} subject(s) deleted`);
      await fetchSubjects();
    } catch (err) {
      showError(err);
    } finally {
      setBulkLoading(false);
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

      await api.post("/admin/import/subjects", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Subjects imported successfully");
      await fetchSubjects();
    } catch (err) {
      showError(err);
    } finally {
      setCsvLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function downloadSampleCsv() {
    const headers =
      "subject_code,subject_name,credit_hours,semester,internal_total,mid_total,final_total,total_marks,status";

    const sample = [
      "CS101,Introduction to Programming,3,1,20,30,50,100,Active",
      "CS102,Discrete Structures,3,1,20,30,50,100,Active",
    ].join("\n");

    const blob = new Blob([headers + "\n" + sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "subjects_sample.csv";
    a.click();

    URL.revokeObjectURL(url);
  }

  async function exportSubjects() {
    try {
      const res = await api.get("/admin/export/subjects", {
        responseType: "blob",
      });

      const blob = new Blob([res.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download = "subjects_export.csv";
      a.click();

      URL.revokeObjectURL(url);
      toast.success("Subjects exported successfully");
    } catch (err) {
      showError(err);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects"
        description="Manage subjects, marks distribution, CSV import, and export."
      />

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <ResourceForm
            fields={fields}
            submitLabel="Create Subject"
            successMessage="Subject created successfully"
            onSubmit={async (values) => {
              await api.post("/admin/subjects", values);
              await fetchSubjects();
            }}
          />
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="space-y-4 pt-6">
          <div>
            <h2 className="text-xl font-black text-slate-950">CSV Tools</h2>
            <p className="mt-1 text-sm text-slate-500">
              Import subjects in bulk or export existing subjects as CSV.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-700">
            <p className="mb-2 font-semibold">CSV columns:</p>
            <p className="rounded border border-amber-100 bg-white p-2 font-mono text-xs">
              subject_code, subject_name, credit_hours, semester, internal_total,
              mid_total, final_total, total_marks, status
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={downloadSampleCsv}
              className="gap-2"
            >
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

            <Button
              type="button"
              variant="secondary"
              onClick={exportSubjects}
              className="gap-2"
            >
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
                Existing Subjects
              </h2>
              <p className="text-sm text-slate-500">
                Search, select, activate, deactivate, delete, or export subject records.
              </p>
            </div>

            <div className="w-full md:w-80">
              <Label className="mb-1.5 block text-slate-700">Search</Label>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search subject..."
              />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-bold text-slate-950">
                {filteredSubjects.length}
              </span>{" "}
              of{" "}
              <span className="font-bold text-slate-950">{subjects.length}</span>{" "}
              subjects. Selected{" "}
              <span className="font-bold text-slate-950">
                {selectedIds.length}
              </span>
              .
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={bulkActivateSelected}
                disabled={bulkLoading || selectedIds.length === 0}
              >
                Activate Selected
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={bulkDeactivateSelected}
                disabled={bulkLoading || selectedIds.length === 0}
              >
                Deactivate Selected
              </Button>

              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={bulkDeleteSelected}
                disabled={bulkLoading || selectedIds.length === 0}
              >
                Delete Selected
              </Button>
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading subjects...</p>
          ) : filteredSubjects.length === 0 ? (
            <p className="text-sm text-slate-500">No subjects found.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-950 text-white">
                  <tr>
                    <th className="p-3 text-left">
                      <input
                        type="checkbox"
                        checked={
                          filteredSubjects.length > 0 &&
                          selectedFilteredCount === filteredSubjects.length
                        }
                        onChange={toggleAllFiltered}
                      />
                    </th>
                    <th className="p-3 text-left">ID</th>
                    <th className="p-3 text-left">Code</th>
                    <th className="p-3 text-left">Name</th>
                    <th className="p-3 text-left">Credits</th>
                    <th className="p-3 text-left">Semester</th>
                    <th className="p-3 text-left">Internal</th>
                    <th className="p-3 text-left">Mid</th>
                    <th className="p-3 text-left">Final</th>
                    <th className="p-3 text-left">Total</th>
                    <th className="p-3 text-left">Status</th>
                    <th className="p-3 text-left">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSubjects.map((s) => (
                    <tr
                      key={s.subject_id}
                      className="border-b hover:bg-amber-50/70"
                    >
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(s.subject_id)}
                          onChange={() => toggleSelected(s.subject_id)}
                        />
                      </td>
                      <td className="p-3 font-semibold">{s.subject_id}</td>
                      <td className="p-3 font-mono text-xs font-semibold">
                        {s.subject_code}
                      </td>
                      <td className="p-3 font-medium text-slate-900">
                        {s.subject_name}
                      </td>
                      <td className="p-3">{s.credit_hours}</td>
                      <td className="p-3">{s.semester}</td>
                      <td className="p-3">{s.internal_total}</td>
                      <td className="p-3">{s.mid_total}</td>
                      <td className="p-3">{s.final_total}</td>
                      <td className="p-3">{s.total_marks}</td>
                      <td className="p-3">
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
                      <td className="p-3">
                        <div className="table-actions">
                          {s.status === "Inactive" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="bg-green-600 text-white hover:bg-green-700"
                              onClick={() => activateSubject(s.subject_id)}
                            >
                              Activate
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => deactivateSubject(s.subject_id)}
                            >
                              Deactivate
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="destructive"
                            className="delete-btn"
                            onClick={() => deleteSubject(s.subject_id)}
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

export default SubjectsPage;
