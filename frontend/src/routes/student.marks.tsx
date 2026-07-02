import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/DashboardLayout";
import { ApiTable } from "@/components/ApiTable";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/student/marks")({
  component: MarksPage,
});

interface Row {
  marks_id: number;
  subject_code: string;
  subject_name: string;
  semester: number;
  session: string;
  internal_obtained: number;
  mid_obtained: number;
  final_obtained: number;
  total_obtained: number;
  grade: string;
  entry_date: string;
  last_updated: string;
}

function MarksPage() {
  return (
    <div>
      <PageHeader title="Marks" description="Your marks across all subjects" />
      <ApiTable<Row>
        url="/student/marks"
        empty="No marks recorded yet"
        columns={[
          { header: "Code", cell: (r) => <Badge variant="secondary">{r.subject_code}</Badge> },
          { header: "Subject", cell: (r) => r.subject_name },
          { header: "Sem", cell: (r) => r.semester },
          { header: "Session", cell: (r) => r.session },
          { header: "Internal", cell: (r) => r.internal_obtained },
          { header: "Mid", cell: (r) => r.mid_obtained },
          { header: "Final", cell: (r) => r.final_obtained },
          { header: "Total", cell: (r) => <span className="font-semibold">{r.total_obtained}</span> },
          { header: "Grade", cell: (r) => <span className="rounded bg-primary/10 px-2 py-0.5 text-primary font-semibold">{r.grade}</span> },
          { header: "Entry", cell: (r) => r.entry_date },
        ]}
      />
    </div>
  );
}
