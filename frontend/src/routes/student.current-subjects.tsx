import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/DashboardLayout";
import { ApiTable } from "@/components/ApiTable";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/student/current-subjects")({
  component: CurrentSubjects,
});

interface Row {
  subject_id: number;
  subject_code: string;
  subject_name: string;
  credit_hours: number;
  semester: number;
  session: string;
}

function CurrentSubjects() {
  return (
    <div>
      <PageHeader title="Current Subjects" description="Subjects enrolled this semester" />
      <ApiTable<Row>
        url="/student/current-subjects"
        empty="No current subjects"
        columns={[
          { header: "ID", cell: (r) => r.subject_id },
          { header: "Code", cell: (r) => <Badge variant="secondary">{r.subject_code}</Badge> },
          { header: "Subject", cell: (r) => r.subject_name },
          { header: "Credit", cell: (r) => r.credit_hours },
          { header: "Sem", cell: (r) => r.semester },
          { header: "Session", cell: (r) => r.session },
        ]}
      />
    </div>
  );
}
