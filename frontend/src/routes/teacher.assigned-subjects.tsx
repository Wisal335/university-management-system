import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/DashboardLayout";
import { ApiTable } from "@/components/ApiTable";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/teacher/assigned-subjects")({
  component: AssignedSubjects,
});

interface Row {
  assignment_id: number;
  subject_id: number;
  subject_code: string;
  subject_name: string;
  credit_hours: number;
  semester: number;
  session: string;
}

function AssignedSubjects() {
  return (
    <div>
      <PageHeader title="Assigned Subjects" description="Subjects assigned to you" />
      <ApiTable<Row>
        url="/teacher/assigned-subjects"
        empty="No subjects assigned yet"
        columns={[
          { header: "Assignment", cell: (r) => <span className="font-mono text-xs">#{r.assignment_id}</span> },
          { header: "Subject ID", cell: (r) => r.subject_id },
          { header: "Code", cell: (r) => <Badge variant="secondary">{r.subject_code}</Badge> },
          { header: "Name", cell: (r) => r.subject_name },
          { header: "Credit", cell: (r) => r.credit_hours },
          { header: "Semester", cell: (r) => r.semester },
          { header: "Session", cell: (r) => r.session },
        ]}
      />
    </div>
  );
}
