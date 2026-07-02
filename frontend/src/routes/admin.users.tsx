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
  TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { LoadingRows, EmptyState } from "@/components/DataState";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Search, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/users")({
  component: UsersPage,
});

interface UserRow {
  user_id: number;
  username: string;
  full_name: string;
  email: string;
  role: string;
  status: string;
}

function UsersPage() {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [tick, setTick] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    setRows(null);

    api
      .get("/admin/users")
      .then((r) => {
        const data = r.data;
        setRows(Array.isArray(data) ? data : data?.items ?? []);
        setSelected([]);
      })
      .catch((e) => {
        showError(e);
        setRows([]);
      });
  }, [tick]);

  function refresh() {
    setTick((t) => t + 1);
  }

  const roles = useMemo(() => {
    const set = new Set<string>();
    rows?.forEach((u) => u.role && set.add(u.role));
    return Array.from(set).sort();
  }, [rows]);

  const statuses = useMemo(() => {
    const set = new Set<string>();
    rows?.forEach((u) => u.status && set.add(u.status));
    return Array.from(set).sort();
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.toLowerCase().trim();

    return (rows ?? []).filter((u) => {
      const matchesSearch =
        !q ||
        u.username?.toLowerCase().includes(q) ||
        u.full_name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q) ||
        u.status?.toLowerCase().includes(q) ||
        String(u.user_id).includes(q);

      const matchesRole = roleFilter === "All" || u.role === roleFilter;
      const matchesStatus = statusFilter === "All" || u.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [rows, search, roleFilter, statusFilter]);

  const selectedFilteredIds = useMemo(
    () => filteredRows.map((u) => u.user_id),
    [filteredRows]
  );

  const selectedCountInFilter = useMemo(
    () => selected.filter((id) => selectedFilteredIds.includes(id)).length,
    [selected, selectedFilteredIds]
  );

  async function deactivate(u: UserRow) {
    try {
      await api.patch(`/admin/users/${u.user_id}/deactivate`);
      toast.success(`Deactivated ${u.username}`);
      refresh();
    } catch (err) {
      showError(err);
    }
  }

  async function activate(u: UserRow) {
    try {
      await api.patch(`/admin/users/${u.user_id}/activate`);
      toast.success(`Activated ${u.username}`);
      refresh();
    } catch (err) {
      showError(err);
    }
  }

  async function deleteUser(u: UserRow) {
    try {
      await api.delete(`/admin/users/${u.user_id}`);
      toast.success(`Deleted ${u.username}`);
      refresh();
    } catch (err) {
      showError(err);
    }
  }

  function toggleSelected(userId: number) {
    setSelected((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function toggleAllFiltered() {
    if (filteredRows.length === 0) return;

    const allFilteredSelected =
      filteredRows.length > 0 &&
      filteredRows.every((u) => selected.includes(u.user_id));

    if (allFilteredSelected) {
      setSelected((prev) => prev.filter((id) => !selectedFilteredIds.includes(id)));
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...selectedFilteredIds])));
    }
  }

  async function bulkAction(action: "bulk-delete" | "bulk-activate" | "bulk-deactivate") {
    if (selected.length === 0) {
      toast.error("Select at least one user");
      return;
    }

    if (action === "bulk-delete" && !window.confirm("Delete selected users permanently?")) {
      return;
    }

    try {
      await api.post(`/admin/users/${action}`, { user_ids: selected });
      toast.success("Bulk action completed");
      refresh();
    } catch (err) {
      showError(err);
    }
  }

  function clearFilters() {
    setSearch("");
    setRoleFilter("All");
    setStatusFilter("All");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Search, filter, activate, deactivate, or delete system users."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-9 rounded-xl text-xs font-bold"
              onClick={() => bulkAction("bulk-activate")}
            >
              Activate Selected
            </Button>

            <Button
              size="sm"
              variant="secondary"
              className="h-9 rounded-xl text-xs font-bold"
              onClick={() => bulkAction("bulk-deactivate")}
            >
              Deactivate Selected
            </Button>

            <Button
              size="sm"
              variant="destructive"
              className="h-9 rounded-xl text-xs font-bold"
              onClick={() => bulkAction("bulk-delete")}
            >
              Delete Selected
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard title="Total Users" value={rows?.length ?? 0} />
        <StatCard title="Filtered" value={filteredRows.length} />
        <StatCard title="Selected" value={selected.length} />
        <StatCard
          title="Active"
          value={(rows ?? []).filter((u) => u.status === "Active").length}
        />
      </div>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-950">User Directory</h2>
              <p className="text-sm text-slate-500">
                Search by name, username, email, role, status, or user ID.
              </p>
            </div>

            {/* <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl font-semibold"
              onClick={refresh}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button> */}
          </div>

          <div className="grid gap-3 md:grid-cols-[1fr_220px_220px_auto] md:items-end">
            <div>
              <Label className="mb-1.5 block text-slate-700">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search user..."
                />
              </div>
            </div>

            <div>
              <Label className="mb-1.5 block text-slate-700">Role</Label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="All">All Roles</option>
                {roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="mb-1.5 block text-slate-700">Status</Label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="All">All Status</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              variant="secondary"
              className="h-10 rounded-xl font-semibold"
              onClick={clearFilters}
            >
              Clear
            </Button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Showing <span className="font-bold text-slate-950">{filteredRows.length}</span> of{" "}
            <span className="font-bold text-slate-950">{rows?.length ?? 0}</span> users.
            Selected <span className="font-bold text-slate-950">{selected.length}</span> users.
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="pt-6">
          {rows === null ? (
            <LoadingRows />
          ) : rows.length === 0 ? (
            <EmptyState />
          ) : filteredRows.length === 0 ? (
            <EmptyState message="No users match your search or filters." />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <Table>
                <TableHeader className="bg-slate-950">
                  <TableRow>
                    <TableHead className="text-white">
                      <input
                        type="checkbox"
                        checked={
                          filteredRows.length > 0 &&
                          selectedCountInFilter === filteredRows.length
                        }
                        onChange={toggleAllFiltered}
                      />
                    </TableHead>
                    <TableHead className="text-white">ID</TableHead>
                    <TableHead className="text-white">Username</TableHead>
                    <TableHead className="text-white">Full Name</TableHead>
                    <TableHead className="text-white">Email</TableHead>
                    <TableHead className="text-white">Role</TableHead>
                    <TableHead className="text-white">Status</TableHead>
                    <TableHead className="text-right text-white">Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredRows.map((u) => (
                    <TableRow key={u.user_id} className="hover:bg-amber-50/70">
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selected.includes(u.user_id)}
                          onChange={() => toggleSelected(u.user_id)}
                        />
                      </TableCell>

                      <TableCell className="font-mono text-xs font-semibold">
                        {u.user_id}
                      </TableCell>

                      <TableCell className="font-semibold text-slate-900">
                        {u.username}
                      </TableCell>

                      <TableCell>{u.full_name}</TableCell>

                      <TableCell className="text-slate-500">
                        {u.email}
                      </TableCell>

                      <TableCell>
                        <Badge variant="secondary" className="rounded-full font-bold">
                          {u.role}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant={u.status === "Active" ? "default" : "outline"}
                          className={
                            u.status === "Active"
                              ? "rounded-full bg-green-100 text-green-700 hover:bg-green-100"
                              : "rounded-full bg-slate-100 text-slate-600"
                          }
                        >
                          {u.status}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex min-w-[180px] justify-end gap-2">
                          {u.status === "Active" ? (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  className="h-9 min-w-[94px] rounded-xl text-xs font-bold"
                                >
                                  Deactivate
                                </Button>
                              </AlertDialogTrigger>

                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Deactivate {u.username}?
                                  </AlertDialogTitle>

                                  <AlertDialogDescription>
                                    This user will no longer be able to login.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>

                                <AlertDialogFooter>
                                  <AlertDialogCancel>
                                    Cancel
                                  </AlertDialogCancel>

                                  <AlertDialogAction
                                    onClick={() => deactivate(u)}
                                  >
                                    Deactivate
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          ) : (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-9 min-w-[94px] rounded-xl text-xs font-bold"
                                >
                                  Activate
                                </Button>
                              </AlertDialogTrigger>

                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Activate {u.username}?
                                  </AlertDialogTitle>

                                  <AlertDialogDescription>
                                    This user will be able to login again.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>

                                <AlertDialogFooter>
                                  <AlertDialogCancel>
                                    Cancel
                                  </AlertDialogCancel>

                                  <AlertDialogAction
                                    onClick={() => activate(u)}
                                  >
                                    Activate
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="h-9 min-w-[74px] rounded-xl text-xs font-bold"
                              >
                                Delete
                              </Button>
                            </AlertDialogTrigger>

                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Permanently delete {u.username}?
                                </AlertDialogTitle>

                                <AlertDialogDescription>
                                  This action cannot be undone. Related student,
                                  teacher, marks, enrollments, assignments and
                                  transcript records may also be deleted.
                                </AlertDialogDescription>
                              </AlertDialogHeader>

                              <AlertDialogFooter>
                                <AlertDialogCancel>
                                  Cancel
                                </AlertDialogCancel>

                                <AlertDialogAction
                                  onClick={() => deleteUser(u)}
                                >
                                  Delete Permanently
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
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
        <h2 className="mt-2 text-3xl font-black text-slate-950">{value}</h2>
      </CardContent>
    </Card>
  );
}
