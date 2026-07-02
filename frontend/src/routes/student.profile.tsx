import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingRows } from "@/components/DataState";

export const Route = createFileRoute("/student/profile")({
  component: ProfilePage,
});

interface Profile {
  user_id?: number;
  student_id?: number;
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  gender?: string;
  date_of_birth?: string;
  registration_number?: string;
  department?: string;
  current_semester?: number;
  admission_date?: string;
  status?: string;
}

function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null);

  useEffect(() => {
    api.get("/student/profile").then((r) => setP(r.data)).catch(showError);
  }, []);

  if (!p) return <div><PageHeader title="Profile" /><LoadingRows /></div>;

  return (
    <div>
      <PageHeader title="Profile" description="Your personal and academic details" />
      <Card className="bg-card/50 backdrop-blur">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4 border-b pb-4 mb-4">
            <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary to-chart-2 text-white text-2xl font-bold flex items-center justify-center">
              {p.full_name?.[0] ?? "S"}
            </div>
            <div>
              <h2 className="text-xl font-bold">{p.full_name}</h2>
              <p className="text-sm text-muted-foreground">{p.registration_number}</p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2 text-sm">
            {([
              ["User ID", p.user_id], ["Student ID", p.student_id],
              ["Email", p.email], ["Phone", p.phone],
              ["Gender", p.gender], ["Date of birth", p.date_of_birth],
              ["Department", p.department], ["Current semester", p.current_semester],
              ["Admission date", p.admission_date], ["Status", p.status],
              ["Address", p.address],
            ] as const).map(([k, v]) => (
              <div key={k} className="flex justify-between border-b py-2">
                <span className="text-muted-foreground">{k}</span>
                <span className="font-medium text-right">{v ?? "—"}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
