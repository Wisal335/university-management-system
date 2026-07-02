import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/DashboardLayout";
import { ApiTable } from "@/components/ApiTable";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/student/subjects")({
  component: MySubjects,
});

interface Row {
  enrollment_id: number;
  subject_id: number;
  subject_code: string;
  subject_name: string;
  credit_hours: number;
  semester: number;
  session: string;
  enrollment_date: string;
  status: string;
}

function MySubjects() {
  return (
    <div>
      <PageHeader title="My Subjects" description="All subjects you have enrolled in" />
      <ApiTable<Row>
        url="/student/subjects"
        empty="No enrollments yet"
        columns={[
          { header: "Enroll #", cell: (r) => <span className="font-mono text-xs">{r.enrollment_id}</span> },
          { header: "Code", cell: (r) => <Badge variant="secondary">{r.subject_code}</Badge> },
          { header: "Subject", cell: (r) => r.subject_name },
          { header: "Credit", cell: (r) => r.credit_hours },
          { header: "Sem", cell: (r) => r.semester },
          { header: "Session", cell: (r) => r.session },
          { header: "Enrolled", cell: (r) => r.enrollment_date },
          { header: "Status", cell: (r) => <Badge variant={r.status === "Active" ? "default" : "outline"}>{r.status}</Badge> },
        ]}
      />
    </div>
  );
}
