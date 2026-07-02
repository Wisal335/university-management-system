import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow
} from "@/components/ui/table";
import { LoadingRows, EmptyState } from "@/components/DataState";
import { Printer, ChevronDown, ChevronUp } from "lucide-react";

export const Route = createFileRoute("/student/transcript")({
  component: TranscriptPage,
});

// ── Types ─────────────────────────────────────────────────────────────────────

interface TranscriptRow {
  transcript_id: number;
  semester: number;
  session: string;
  gpa: number;
  cgpa: number;
  total_credit_hours: number;
  earned_credit_hours: number;
  result_date: string;
  is_approved: boolean;
  approved_at: string | null;
}

interface SubjectDetail {
  subject_code: string;
  subject_name: string;
  credit_hours: number;
  internal_obtained: number;
  mid_obtained: number;
  final_obtained: number;
  total_obtained: number;
  grade: string;
  grade_point: number;
}

interface TranscriptDetail extends TranscriptRow {
  student_name: string;
  registration_number: string;
  department: string;
  email: string;
  admission_date: string;
  subjects: SubjectDetail[];
}

// ── Page ──────────────────────────────────────────────────────────────────────

function TranscriptPage() {
  const [rows, setRows] = useState<TranscriptRow[] | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [details, setDetails] = useState<Record<number, TranscriptDetail>>({});
  const [loadingDetail, setLoadingDetail] = useState<number | null>(null);

  useEffect(() => {
    api
      .get<TranscriptRow[]>("/student/transcript")
      .then((r) => {
        const data = r.data;
        setRows(Array.isArray(data) ? data : data ? [data] : []);
      })
      .catch((e) => {
        showError(e);
        setRows([]);
      });
  }, []);

  async function toggleExpand(transcriptId: number) {
    if (expanded === transcriptId) {
      setExpanded(null);
      return;
    }
    setExpanded(transcriptId);

    if (!details[transcriptId]) {
      setLoadingDetail(transcriptId);
      try {
        const r = await api.get<TranscriptDetail>(`/transcript/detail/${transcriptId}`);
        setDetails((prev) => ({ ...prev, [transcriptId]: r.data }));
      } catch (err) {
        showError(err);
      } finally {
        setLoadingDetail(null);
      }
    }
  }

  const latest = rows?.[rows.length - 1];

  return (
    <div>
      <PageHeader title="My Transcript" description="Your official academic record" />

      {/* ── Summary cards ── */}
      {latest && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <StatCard
            label="Latest GPA"
            value={latest.gpa}
            grad="from-chart-1 to-chart-2"
          />
          <StatCard
            label="CGPA"
            value={latest.cgpa}
            grad="from-primary to-chart-3"
          />
          <StatCard
            label="Earned Credits"
            value={`${latest.earned_credit_hours} / ${latest.total_credit_hours}`}
            grad="from-chart-4 to-chart-5"
          />
          <StatCard
            label="Completed Semesters"
            value={rows?.length ?? 0}
            grad="from-chart-2 to-chart-3"
          />
        </div>
      )}

      {/* ── Transcript list ── */}
      <Card className="bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle>Semester-wise Transcripts</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {rows === null ? (
            <LoadingRows />
          ) : rows.length === 0 ? (
            <EmptyState message="No approved transcripts yet. Your admin will approve your transcript after generation." />
          ) : (
            <div className="space-y-3">
              {rows.map((row) => (
                <div
                  key={row.transcript_id}
                  className="rounded-xl border bg-background overflow-hidden"
                >
                  {/* Row header */}
                  <button
                    className="w-full text-left px-5 py-4 flex items-center justify-between hover:bg-muted/30 transition-colors"
                    onClick={() => toggleExpand(row.transcript_id)}
                  >
                    <div className="flex items-center gap-6 flex-wrap">
                      <div>
                        <div className="text-xs text-muted-foreground">Semester</div>
                        <div className="font-semibold text-lg">{row.semester}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Session</div>
                        <div className="font-medium">{row.session}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">GPA</div>
                        <div className="font-bold text-primary">{row.gpa}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">CGPA</div>
                        <div className="font-bold">{row.cgpa}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Credits</div>
                        <div>
                          {row.earned_credit_hours}/{row.total_credit_hours}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Result Date</div>
                        <div className="text-sm">{row.result_date}</div>
                      </div>
                      <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                        ✓ Approved
                      </Badge>
                    </div>
                    <div className="ml-4">
                      {expanded === row.transcript_id ? (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </button>

                  {/* Expanded detail */}
                  {expanded === row.transcript_id && (
                    <div className="border-t">
                      {loadingDetail === row.transcript_id ? (
                        <div className="p-6 text-sm text-muted-foreground">
                          Loading details...
                        </div>
                      ) : details[row.transcript_id] ? (
                        <TranscriptDetailView detail={details[row.transcript_id]} />
                      ) : null}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ── Detailed Transcript View (printable) ─────────────────────────────────────

function TranscriptDetailView({ detail }: { detail: TranscriptDetail }) {
  function handlePrint() {
    const printContent = document.getElementById(`transcript-print-${detail.transcript_id}`);
    if (!printContent) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Official Transcript - ${detail.student_name}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Times New Roman', serif; color: #000; background: #fff; padding: 40px; }
          .header { text-align: center; margin-bottom: 24px; border-bottom: 3px double #000; padding-bottom: 16px; }
          .university-name { font-size: 24px; font-weight: bold; letter-spacing: 1px; }
          .doc-title { font-size: 14px; font-weight: bold; text-transform: uppercase; margin-top: 6px; letter-spacing: 2px; }
          .student-info { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; margin: 20px 0; font-size: 13px; }
          .student-info .label { font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 12px; }
          th { background: #f0f0f0; border: 1px solid #999; padding: 7px 10px; text-align: left; font-weight: bold; }
          td { border: 1px solid #ccc; padding: 6px 10px; }
          td.right { text-align: right; }
          .gpa-row { background: #f9f9f9; font-weight: bold; }
          .footer { margin-top: 40px; display: flex; justify-content: space-between; font-size: 12px; }
          .sig-line { border-top: 1px solid #000; width: 180px; text-align: center; padding-top: 6px; }
          .stamp { text-align: center; margin-top: 40px; font-size: 10px; color: #555; }
          .grade-F { color: red; font-weight: bold; }
        </style>
      </head>
      <body>
        ${printContent.innerHTML}
      </body>
      </html>
    `);
    win.document.close();
    win.print();
  }

  return (
    <div className="p-6">
      {/* Print button */}
      <div className="flex justify-end mb-4">
        <Button variant="outline" size="sm" onClick={handlePrint}>
          <Printer className="h-4 w-4 mr-2" />
          Print Official Transcript
        </Button>
      </div>

      {/* Printable content */}
      <div id={`transcript-print-${detail.transcript_id}`}>
        {/* University header */}
        <div className="header text-center border-b-2 pb-4 mb-5">
          <div className="text-2xl font-bold tracking-wider">UNIVERSITY MANAGEMENT SYSTEM</div>
          <div className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mt-1">
            Official Academic Transcript
          </div>
        </div>

        {/* Student info */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm mb-5">
          <div>
            <span className="font-semibold">Student Name: </span>
            {detail.student_name}
          </div>
          <div>
            <span className="font-semibold">Registration #: </span>
            {detail.registration_number}
          </div>
          <div>
            <span className="font-semibold">Department: </span>
            {detail.department}
          </div>
          <div>
            <span className="font-semibold">Email: </span>
            {detail.email}
          </div>
          <div>
            <span className="font-semibold">Semester: </span>
            {detail.semester}
          </div>
          <div>
            <span className="font-semibold">Session: </span>
            {detail.session}
          </div>
          <div>
            <span className="font-semibold">Admission Date: </span>
            {detail.admission_date}
          </div>
          <div>
            <span className="font-semibold">Result Date: </span>
            {detail.result_date}
          </div>
        </div>

        {/* Subject marks table */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sr.</TableHead>
              <TableHead>Subject Code</TableHead>
              <TableHead>Subject Name</TableHead>
              <TableHead className="text-right">Credit Hrs</TableHead>
              <TableHead className="text-right">Internal</TableHead>
              <TableHead className="text-right">Mid</TableHead>
              <TableHead className="text-right">Final</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Grade</TableHead>
              <TableHead className="text-right">GP</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {detail.subjects.map((s, i) => (
              <TableRow key={i}>
                <TableCell>{i + 1}</TableCell>
                <TableCell className="font-mono text-xs">{s.subject_code}</TableCell>
                <TableCell>{s.subject_name}</TableCell>
                <TableCell className="text-right">{s.credit_hours}</TableCell>
                <TableCell className="text-right">{s.internal_obtained}</TableCell>
                <TableCell className="text-right">{s.mid_obtained}</TableCell>
                <TableCell className="text-right">{s.final_obtained}</TableCell>
                <TableCell className="text-right font-semibold">{s.total_obtained}</TableCell>
                <TableCell className="text-right">
                  <Badge variant={s.grade === "F" ? "destructive" : "outline"}>
                    {s.grade}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">{s.grade_point.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* GPA summary */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <SumCard label="GPA (This Semester)" value={detail.gpa} />
          <SumCard label="Cumulative GPA" value={detail.cgpa} />
          <SumCard
            label="Earned Credits"
            value={`${detail.earned_credit_hours} / ${detail.total_credit_hours}`}
          />
          <SumCard label="Approved On" value={detail.approved_at ?? "—"} />
        </div>

        {/* Signature section */}
        <div className="mt-10 flex justify-between text-sm">
          <div className="text-center">
            <div className="border-t border-foreground w-44 mx-auto pt-2">Controller of Examinations</div>
          </div>
          <div className="text-center">
            <div className="border-t border-foreground w-44 mx-auto pt-2">Registrar</div>
          </div>
          <div className="text-center">
            <div className="border-t border-foreground w-44 mx-auto pt-2">Dean / HoD</div>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          This is an official transcript generated by the University Management System.
          Any alteration renders it void.
        </p>
      </div>
    </div>
  );
}

// ── Small reusable components ─────────────────────────────────────────────────

function StatCard({
  label,
  value,
  grad: _grad,
}: {
  label: string;
  value: React.ReactNode;
  grad: string;
}) {
  return (
    <div className="ums-transcript-stat rounded-2xl border p-5 shadow-lg">
      <div className="text-xs font-bold uppercase tracking-wide text-[#6b6258]">{label}</div>
      <div className="mt-2 text-3xl font-black text-[#181716]">{value}</div>
    </div>
  );
}

function SumCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3 text-sm">
      <div className="text-xs text-muted-foreground mb-1">{label}</div>
      <div className="font-bold text-lg">{value}</div>
    </div>
  );
}