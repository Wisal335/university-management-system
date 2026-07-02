import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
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

export const Route = createFileRoute("/admin/departments")({
  component: DepartmentsPage,
});

type Department = {
  department_id: number;
  department_name: string;
  department_code: string;
  status: string;
};

const initial = {
  department_name: "",
  department_code: "",
  status: "Active",
};

function DepartmentsPage() {
  const [v, setV] = useState(initial);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const set = (k: keyof typeof initial, val: string) =>
    setV((p) => ({ ...p, [k]: val }));

  async function loadDepartments() {
    setTableLoading(true);
    try {
      const res = await api.get("/setup/departments");
      setDepartments(res.data ?? []);
      setSelectedIds([]);
    } catch (err) {
      showError(err);
    } finally {
      setTableLoading(false);
    }
  }

  useEffect(() => {
    loadDepartments();
  }, []);

  const filteredDepartments = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return departments;

    return departments.filter(
      (d) =>
        d.department_name?.toLowerCase().includes(q) ||
        d.department_code?.toLowerCase().includes(q) ||
        d.status?.toLowerCase().includes(q) ||
        String(d.department_id).includes(q)
    );
  }, [departments, search]);

  const allFilteredSelected =
    filteredDepartments.length > 0 &&
    filteredDepartments.every((d) => selectedIds.includes(d.department_id));

  function toggleOne(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleAllFiltered() {
    const ids = filteredDepartments.map((d) => d.department_id);
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!v.department_name || !v.department_code) {
      toast.error("Department name and code are required");
      return;
    }

    setLoading(true);

    try {
      await api.post("/setup/departments", {
        department_name: v.department_name,
        department_code: v.department_code.toUpperCase(),
        status: v.status,
      });

      toast.success("Department created successfully");
      setV(initial);
      await loadDepartments();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  async function deactivateDepartment(departmentId: number) {
    if (!window.confirm("Deactivate this department?")) return;

    try {
      await api.patch(`/setup/departments/${departmentId}/deactivate`);
      toast.success("Department deactivated successfully");
      await loadDepartments();
    } catch (err) {
      showError(err);
    }
  }

  async function activateDepartment(departmentId: number) {
    try {
      await api.patch(`/setup/departments/${departmentId}/activate`);
      toast.success("Department activated successfully");
      await loadDepartments();
    } catch (err) {
      showError(err);
    }
  }

  async function deleteDepartment(departmentId: number) {
    if (!window.confirm("Delete this department permanently?")) return;

    try {
      await api.delete(`/setup/departments/${departmentId}`);
      toast.success("Department deleted successfully");
      await loadDepartments();
    } catch (err) {
      showError(err);
    }
  }

  async function bulkAction(action: "activate" | "deactivate" | "delete") {
    if (selectedIds.length === 0) {
      toast.error("Select at least one department");
      return;
    }

    if (action === "delete" && !window.confirm("Delete selected departments permanently?")) return;
    if (action === "deactivate" && !window.confirm("Deactivate selected departments?")) return;

    try {
      for (const id of selectedIds) {
        if (action === "activate") await api.patch(`/setup/departments/${id}/activate`);
        if (action === "deactivate") await api.patch(`/setup/departments/${id}/deactivate`);
        if (action === "delete") await api.delete(`/setup/departments/${id}`);
      }
      toast.success("Bulk action completed");
      await loadDepartments();
    } catch (err) {
      showError(err);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description="Create and manage academic departments used across students and teachers."
      />

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <form onSubmit={submit} className="space-y-6">
            <h3 className="text-sm font-black uppercase tracking-wide text-amber-600">
              Department Details
            </h3>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Department Name *">
                <Input
                  value={v.department_name}
                  onChange={(e) => set("department_name", e.target.value)}
                  placeholder="BS Computer Science"
                />
              </Field>

              <Field label="Department Code *">
                <Input
                  value={v.department_code}
                  onChange={(e) => set("department_code", e.target.value.toUpperCase())}
                  placeholder="CS"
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
              {loading ? "Creating..." : "Create Department"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-950">Existing Departments</h2>
              <p className="text-sm text-slate-500">
                Search, select, activate, deactivate, or delete departments.
              </p>
            </div>

            <div className="w-full md:w-80">
              <Label className="mb-1.5 block text-slate-700">Search</Label>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search department..."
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
            <p className="text-sm text-slate-500">Loading departments...</p>
          ) : filteredDepartments.length === 0 ? (
            <p className="text-sm text-slate-500">No departments found.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-950 text-white">
                  <tr>
                    <th className="p-3 text-left">
                      <input type="checkbox" checked={allFilteredSelected} onChange={toggleAllFiltered} />
                    </th>
                    <th className="p-3 text-left">Department ID</th>
                    <th className="p-3 text-left">Department Name</th>
                    <th className="p-3 text-left">Code</th>
                    <th className="p-3 text-left">Status</th>
                    <th className="p-3 text-left">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDepartments.map((d) => (
                    <tr key={d.department_id} className="border-b hover:bg-amber-50/70">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(d.department_id)}
                          onChange={() => toggleOne(d.department_id)}
                        />
                      </td>
                      <td className="p-3 font-semibold">{d.department_id}</td>
                      <td className="p-3 font-medium text-slate-900">{d.department_name}</td>
                      <td className="p-3 font-mono text-xs font-semibold">{d.department_code}</td>
                      <td className="p-3">
                        <span
                          className={
                            d.status === "Active"
                              ? "rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700"
                              : "rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                          }
                        >
                          {d.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="table-actions">
                          {d.status === "Inactive" ? (
                            <Button
                              size="sm"
                              className="bg-green-600 text-white hover:bg-green-700"
                              onClick={() => activateDepartment(d.department_id)}
                            >
                              Activate
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => deactivateDepartment(d.department_id)}
                            >
                              Deactivate
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="destructive"
                            className="delete-btn"
                            onClick={() => deleteDepartment(d.department_id)}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="mb-1.5 block text-slate-700">{label}</Label>
      {children}
    </div>
  );
}
