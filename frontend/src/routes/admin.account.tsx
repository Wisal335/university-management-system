import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin/account")({
  component: AccountPage,
});

function AccountPage() { return <SharedAccount admin />; }

export function SharedAccount({ admin = false }: { admin?: boolean }) {
  const { user } = useAuth();
  const [oldP, setOldP] = useState("");
  const [newP, setNewP] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetId, setResetId] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  async function changePwd(e: React.FormEvent) {
    e.preventDefault();
    if (!oldP || !newP) return toast.error("Both fields required");
    if (newP.length < 6) return toast.error("New password must be at least 6 chars");
    setLoading(true);
    try {
      await api.post("/account/change-password", { old_password: oldP, new_password: newP });
      toast.success("Password changed successfully");
      setOldP(""); setNewP("");
    } catch (err) { showError(err); }
    finally { setLoading(false); }
  }

  async function resetForUser(e: React.FormEvent) {
    e.preventDefault();
    if (!resetId) return toast.error("User ID required");
    setResetLoading(true);
    try {
      await api.post("/account/admin-reset-password", { user_id: Number(resetId) });
      toast.success("Password reset successfully. New password sent by email.");
      setResetId("");
    } catch (err) { showError(err); }
    finally { setResetLoading(false); }
  }

  return (
    <div>
      <PageHeader title="Account" description="Manage your password and settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card/50 backdrop-blur">
          <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row k="Username" v={user?.username} />
            <Row k="Role" v={user?.role} />
            <Row k="User ID" v={user?.user_id} />
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur">
          <CardHeader><CardTitle>Change Password</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={changePwd} className="space-y-3">
              <div><Label>Old password</Label><Input type="password" value={oldP} onChange={(e) => setOldP(e.target.value)} /></div>
              <div><Label>New password</Label><Input type="password" value={newP} onChange={(e) => setNewP(e.target.value)} /></div>
              <Button type="submit" disabled={loading}>{loading ? "Updating..." : "Update password"}</Button>
            </form>
          </CardContent>
        </Card>

        {admin && (
          <Card className="bg-card/50 backdrop-blur lg:col-span-2">
            <CardHeader><CardTitle>Admin: Reset User Password</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={resetForUser} className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[200px]">
                  <Label>User ID</Label>
                  <Input type="number" value={resetId} onChange={(e) => setResetId(e.target.value)} />
                </div>
                <Button type="submit" variant="secondary" disabled={resetLoading}>
                  {resetLoading ? "Resetting..." : "Reset Password"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b last:border-0 py-2">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium">{v ?? "—"}</span>
    </div>
  );
}
