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

export const Route = createFileRoute("/admin/sessions")({
  component: SessionsPage,
});

type AcademicSession = {
  session_id: number;
  session_name: string;
  status: string;
};

const initial = {
  session_name: "",
  status: "Active",
};

function SessionsPage() {
  const [v, setV] = useState(initial);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const set = (k: keyof typeof initial, val: string) =>
    setV((p) => ({ ...p, [k]: val }));

  async function loadSessions() {
    setTableLoading(true);
    try {
      const res = await api.get("/setup/sessions");
      setSessions(res.data ?? []);
      setSelectedIds([]);
    } catch (err) {
      showError(err);
    } finally {
      setTableLoading(false);
    }
  }

  useEffect(() => {
    loadSessions();
  }, []);

  const filteredSessions = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return sessions;

    return sessions.filter(
      (s) =>
        s.session_name?.toLowerCase().includes(q) ||
        s.status?.toLowerCase().includes(q) ||
        String(s.session_id).includes(q)
    );
  }, [sessions, search]);

  const allFilteredSelected =
    filteredSessions.length > 0 &&
    filteredSessions.every((s) => selectedIds.includes(s.session_id));

  function toggleOne(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleAllFiltered() {
    const ids = filteredSessions.map((s) => s.session_id);
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!v.session_name) {
      toast.error("Session name is required");
      return;
    }

    setLoading(true);

    try {
      await api.post("/setup/sessions", {
        session_name: v.session_name,
        status: v.status,
      });

      toast.success("Academic session created successfully");
      setV(initial);
      await loadSessions();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  async function deactivateSession(sessionId: number) {
    if (!window.confirm("Deactivate this session?")) return;

    try {
      await api.patch(`/setup/sessions/${sessionId}/deactivate`);
      toast.success("Session deactivated successfully");
      await loadSessions();
    } catch (err) {
      showError(err);
    }
  }

  async function activateSession(sessionId: number) {
    try {
      await api.patch(`/setup/sessions/${sessionId}/activate`);
      toast.success("Session activated successfully");
      await loadSessions();
    } catch (err) {
      showError(err);
    }
  }

  async function deleteSession(sessionId: number) {
    if (!window.confirm("Delete this session permanently?")) return;

    try {
      await api.delete(`/setup/sessions/${sessionId}`);
      toast.success("Session deleted successfully");
      await loadSessions();
    } catch (err) {
      showError(err);
    }
  }

  async function bulkAction(action: "activate" | "deactivate" | "delete") {
    if (selectedIds.length === 0) {
      toast.error("Select at least one session");
      return;
    }

    if (action === "delete" && !window.confirm("Delete selected sessions permanently?")) return;
    if (action === "deactivate" && !window.confirm("Deactivate selected sessions?")) return;

    try {
      for (const id of selectedIds) {
        if (action === "activate") await api.patch(`/setup/sessions/${id}/activate`);
        if (action === "deactivate") await api.patch(`/setup/sessions/${id}/deactivate`);
        if (action === "delete") await api.delete(`/setup/sessions/${id}`);
      }
      toast.success("Bulk action completed");
      await loadSessions();
    } catch (err) {
      showError(err);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Sessions"
        description="Create and manage sessions used in enrollments, assignments, marks and transcripts."
      />

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <form onSubmit={submit} className="space-y-6">
            <h3 className="text-sm font-black uppercase tracking-wide text-amber-600">
              Session Details
            </h3>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Session Name *">
                <Input
                  value={v.session_name}
                  onChange={(e) => set("session_name", e.target.value)}
                  placeholder="Spring 2026"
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
              {loading ? "Creating..." : "Create Session"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-950">Existing Sessions</h2>
              <p className="text-sm text-slate-500">
                Search, select, activate, deactivate, or delete sessions.
              </p>
            </div>

            <div className="w-full md:w-80">
              <Label className="mb-1.5 block text-slate-700">Search</Label>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search session..."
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
            <p className="text-sm text-slate-500">Loading sessions...</p>
          ) : filteredSessions.length === 0 ? (
            <p className="text-sm text-slate-500">No sessions found.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-950 text-white">
                  <tr>
                    <th className="p-3 text-left">
                      <input type="checkbox" checked={allFilteredSelected} onChange={toggleAllFiltered} />
                    </th>
                    <th className="p-3 text-left">Session ID</th>
                    <th className="p-3 text-left">Session Name</th>
                    <th className="p-3 text-left">Status</th>
                    <th className="p-3 text-left">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSessions.map((s) => (
                    <tr key={s.session_id} className="border-b hover:bg-amber-50/70">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(s.session_id)}
                          onChange={() => toggleOne(s.session_id)}
                        />
                      </td>
                      <td className="p-3 font-semibold">{s.session_id}</td>
                      <td className="p-3 font-medium text-slate-900">{s.session_name}</td>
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
                              className="bg-green-600 text-white hover:bg-green-700"
                              onClick={() => activateSession(s.session_id)}
                            >
                              Activate
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => deactivateSession(s.session_id)}
                            >
                              Deactivate
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="destructive"
                            className="delete-btn"
                            onClick={() => deleteSession(s.session_id)}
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
