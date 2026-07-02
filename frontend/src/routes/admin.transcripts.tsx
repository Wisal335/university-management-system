import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { api, showError } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Printer,
  CheckCircle,
  Clock,
  Eye,
  Search,
  X,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/transcripts")({
  component: TranscriptsPage,
});

interface SubjectMark {
  subject_code: string;
  subject_name: string;
  credit_hours?: number;
  grade?: string;
  total_obtained?: number;
  internal_obtained?: number;
  mid_obtained?: number;
  final_obtained?: number;
  grade_point?: number;
}

interface GeneratedTranscript {
  message?: string;
  error?: string;
  transcript_id?: number;
  student_id?: number;
  semester?: number;
  session?: string;
  subjects?: SubjectMark[];
  gpa?: number;
  cgpa?: number;
  total_credit_hours?: number;
  earned_credit_hours?: number;
  promoted?: boolean;
  new_current_semester?: number;
  is_approved?: boolean;
}

interface TranscriptRow {
  transcript_id: number;
  student_id: number;
  student_name: string;
  registration_number: string;
  department: string;
  semester: number;
  session: string;
  gpa: number | null;
  cgpa: number | null;
  total_credit_hours: number;
  earned_credit_hours: number;
  result_date: string;
  is_approved: boolean;
  approved_at: string | null;
}

interface TranscriptDetail extends TranscriptRow {
  email: string;
  admission_date: string;
  subjects: Required<SubjectMark>[];
}

interface SessionOption {
  session_id: number;
  session_name: string;
  label?: string;
}

function TranscriptsPage() {
  const [genForm, setGenForm] = useState({
    student_id: "",
    semester: "",
    session: "",
  });

  const [semForm, setSemForm] = useState({
    semester: "",
    session: "",
  });

  const [generated, setGenerated] = useState<GeneratedTranscript | null>(null);
  const [bulkResults, setBulkResults] = useState<GeneratedTranscript[] | null>(null);
  const [allTranscripts, setAllTranscripts] = useState<TranscriptRow[] | null>(null);
  const [activeSessions, setActiveSessions] = useState<SessionOption[]>([]);

  const [loading1, setLoading1] = useState(false);
  const [loading2, setLoading2] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [bulkApproving, setBulkApproving] = useState(false);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [sessionFilter, setSessionFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");

  const [detail, setDetail] = useState<TranscriptDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    loadAllTranscripts();
    loadActiveSessions();
  }, []);

  async function loadActiveSessions() {
    try {
      const r = await api.get<SessionOption[]>("/academic/sessions");
      setActiveSessions(Array.isArray(r.data) ? r.data : []);
    } catch (err) {
      showError(err);
      setActiveSessions([]);
    }
  }

  async function loadAllTranscripts() {
    setLoadingList(true);
    try {
      const r = await api.get<TranscriptRow[]>("/transcript/all");
      setAllTranscripts(r.data ?? []);
      setSelectedIds([]);
    } catch (err) {
      showError(err);
      setAllTranscripts([]);
    } finally {
      setLoadingList(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setLoading1(true);
    setGenerated(null);

    try {
      const r = await api.post<GeneratedTranscript>("/transcript/generate-student", {
        student_id: Number(genForm.student_id),
        semester: Number(genForm.semester),
        session: genForm.session,
      });

      setGenerated(r.data);
      toast.success("Transcript generated. It is pending approval.");
      await loadAllTranscripts();

      if (r.data?.transcript_id) {
        await openOfficialTranscript(r.data.transcript_id);
      }
    } catch (err) {
      showError(err);
    } finally {
      setLoading1(false);
    }
  }

  async function handleGenerateSemester(e: React.FormEvent) {
    e.preventDefault();
    setLoading2(true);
    setBulkResults(null);

    try {
      const r = await api.post("/transcript/generate-semester", {
        semester: Number(semForm.semester),
        session: semForm.session,
      });

      const data = r.data;
      setBulkResults(Array.isArray(data) ? data : data?.results ?? []);
      toast.success("Semester transcript generation completed.");
      await loadAllTranscripts();
    } catch (err) {
      showError(err);
    } finally {
      setLoading2(false);
    }
  }

  async function handleApprove(transcriptId: number) {
    setApprovingId(transcriptId);

    try {
      await api.post(`/transcript/approve/${transcriptId}`);
      toast.success("Transcript approved successfully");
      await loadAllTranscripts();
    } catch (err) {
      showError(err);
    } finally {
      setApprovingId(null);
    }
  }

  async function approveSelected() {
    if (selectedIds.length === 0) {
      toast.error("Select transcripts first");
      return;
    }

    setBulkApproving(true);

    try {
      const res = await api.post("/transcript/approve-selected", {
        transcript_ids: selectedIds,
      });

      toast.success(
        `${res.data?.approved_count ?? selectedIds.length} transcript(s) approved`
      );

      setSelectedIds([]);
      await loadAllTranscripts();
    } catch (err) {
      showError(err);
    } finally {
      setBulkApproving(false);
    }
  }

  async function approveAllPending() {
    const pendingCount = pending.length;

    if (pendingCount === 0) {
      toast.error("No pending transcripts found");
      return;
    }

    if (!window.confirm(`Approve all ${pendingCount} pending transcripts?`)) return;

    setBulkApproving(true);

    try {
      const res = await api.post("/transcript/approve-all");

      toast.success(
        `${res.data?.approved_count ?? pendingCount} transcript(s) approved`
      );

      setSelectedIds([]);
      await loadAllTranscripts();
    } catch (err) {
      showError(err);
    } finally {
      setBulkApproving(false);
    }
  }

  async function openOfficialTranscript(transcriptId: number) {
    setDetailLoading(true);

    try {
      const r = await api.get<TranscriptDetail>(`/transcript/detail/${transcriptId}`);
      setDetail(r.data);
      setTimeout(() => {
        document.getElementById("official-transcript-section")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    } catch (err) {
      showError(err);
    } finally {
      setDetailLoading(false);
    }
  }

  function closeOfficialTranscript() {
    setDetail(null);
  }

  function toggleSelection(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const pending = useMemo(
    () => allTranscripts?.filter((t) => !t.is_approved) ?? [],
    [allTranscripts]
  );

  const approved = useMemo(
    () => allTranscripts?.filter((t) => t.is_approved) ?? [],
    [allTranscripts]
  );

  const departments = useMemo(() => {
    const set = new Set<string>();
    allTranscripts?.forEach((t) => t.department && set.add(t.department));
    return Array.from(set).sort();
  }, [allTranscripts]);

  const sessions = useMemo(() => {
    const set = new Set<string>();
    allTranscripts?.forEach((t) => t.session && set.add(t.session));
    return Array.from(set).sort();
  }, [allTranscripts]);

  function filterRows(rows: TranscriptRow[]) {
    const q = search.toLowerCase().trim();

    return rows.filter((t) => {
      const matchesSearch =
        !q ||
        t.student_name?.toLowerCase().includes(q) ||
        t.registration_number?.toLowerCase().includes(q) ||
        t.department?.toLowerCase().includes(q) ||
        String(t.student_id).includes(q) ||
        String(t.transcript_id).includes(q);

      const matchesSemester =
        !semesterFilter || String(t.semester) === semesterFilter;

      const matchesSession =
        !sessionFilter || t.session === sessionFilter;

      const matchesDepartment =
        !departmentFilter || t.department === departmentFilter;

      return matchesSearch && matchesSemester && matchesSession && matchesDepartment;
    });
  }

  const filteredPending = filterRows(pending);
  const filteredApproved = filterRows(approved);

  const bulkSuccessCount = bulkResults?.filter((x) => x.message && !x.error).length ?? 0;
  const bulkErrorCount = bulkResults?.filter((x) => x.error || !x.message).length ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Transcripts"
        description="Generate semester transcripts, approve selected records, and view official transcript documents."
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard title="Total Transcripts" value={allTranscripts?.length ?? 0} />
        <StatCard title="Pending Approval" value={pending.length} />
        <StatCard title="Approved" value={approved.length} />
        <StatCard title="Selected" value={selectedIds.length} />
      </div>

      {detailLoading && (
        <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">Loading official transcript...</p>
          </CardContent>
        </Card>
      )}

      {detail && (
        <Card
          id="official-transcript-section"
          className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl"
        >
          <CardHeader>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <CardTitle>Official Transcript View</CardTitle>
              <div className="flex flex-wrap gap-2">
                {!detail.is_approved && (
                  <Button
                    onClick={() => handleApprove(detail.transcript_id)}
                    disabled={approvingId === detail.transcript_id}
                    className="bg-green-600 text-white hover:bg-green-700"
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    {approvingId === detail.transcript_id ? "Approving..." : "Approve Transcript"}
                  </Button>
                )}

                <Button variant="outline" onClick={closeOfficialTranscript}>
                  <X className="mr-2 h-4 w-4" />
                  Close
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <OfficialTranscriptView detail={detail} />
          </CardContent>
        </Card>
      )}

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardHeader>
          <CardTitle>Generate Student Transcript</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleGenerate}
            className="mb-6 grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]"
          >
            <div>
              <Label>Student ID</Label>
              <Input
                type="number"
                value={genForm.student_id}
                onChange={(e) =>
                  setGenForm({ ...genForm, student_id: e.target.value })
                }
                required
              />
            </div>

            <div>
              <Label>Semester</Label>
              <Input
                type="number"
                min={1}
                max={8}
                value={genForm.semester}
                onChange={(e) =>
                  setGenForm({ ...genForm, semester: e.target.value })
                }
                required
              />
            </div>

            <div>
              <Label>Session</Label>
              <select
                value={genForm.session}
                onChange={(e) =>
                  setGenForm({ ...genForm, session: e.target.value })
                }
                required
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select session</option>
                {activeSessions.map((s) => (
                  <option key={s.session_id} value={s.session_name}>
                    {s.session_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <Button type="submit" disabled={loading1}>
                {loading1 ? "Generating..." : "Generate & View"}
              </Button>
            </div>
          </form>

          {generated && !detail && (
            <TranscriptPreview
              transcript={generated}
              onOpen={() =>
                generated.transcript_id && openOfficialTranscript(generated.transcript_id)
              }
            />
          )}
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardHeader>
          <CardTitle>Generate Semester-Wide Transcripts</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleGenerateSemester}
            className="mb-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]"
          >
            <div>
              <Label>Semester</Label>
              <Input
                type="number"
                min={1}
                max={8}
                value={semForm.semester}
                onChange={(e) =>
                  setSemForm({ ...semForm, semester: e.target.value })
                }
                required
              />
            </div>

            <div>
              <Label>Session</Label>
              <select
                value={semForm.session}
                onChange={(e) =>
                  setSemForm({ ...semForm, session: e.target.value })
                }
                required
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select session</option>
                {activeSessions.map((s) => (
                  <option key={s.session_id} value={s.session_name}>
                    {s.session_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <Button type="submit" disabled={loading2}>
                {loading2 ? "Generating..." : "Generate All"}
              </Button>
            </div>
          </form>

          {bulkResults && bulkResults.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="rounded-full bg-green-100 px-3 py-1 font-semibold text-green-700">
                  Generated: {bulkSuccessCount}
                </span>
                <span className="rounded-full bg-yellow-100 px-3 py-1 font-semibold text-yellow-700">
                  Missing/Errors: {bulkErrorCount}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                  Total Processed: {bulkResults.length}
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Semester</TableHead>
                      <TableHead>Session</TableHead>
                      <TableHead className="text-right">GPA</TableHead>
                      <TableHead className="text-right">CGPA</TableHead>
                      <TableHead>Promoted</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Reason / Action</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {bulkResults.map((t, i) => (
                      <TableRow key={i}>
                        <TableCell>#{t.student_id}</TableCell>
                        <TableCell>{t.semester ?? semForm.semester}</TableCell>
                        <TableCell>{t.session ?? semForm.session}</TableCell>
                        <TableCell className="text-right">{t.gpa ?? "—"}</TableCell>
                        <TableCell className="text-right">{t.cgpa ?? "—"}</TableCell>
                        <TableCell>{t.promoted ? "Yes" : "No"}</TableCell>
                        <TableCell>
                          {t.message && !t.error ? (
                            <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">
                              Pending Approval
                            </Badge>
                          ) : (
                            <Badge className="bg-red-100 text-red-700 hover:bg-red-100">
                              Missing Marks
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="max-w-[320px] text-sm text-slate-600">
                          {t.message && !t.error ? (
                            t.transcript_id ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openOfficialTranscript(t.transcript_id!)}
                              >
                                <Eye className="mr-1 h-4 w-4" />
                                View
                              </Button>
                            ) : (
                              "Generated"
                            )
                          ) : (
                            <span className="flex items-start gap-2">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                              {t.error ?? "Could not generate transcript. Check missing marks."}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardContent className="space-y-4 pt-6">
          <div>
            <h2 className="text-xl font-black text-slate-950">Transcript Filters</h2>
            <p className="text-sm text-slate-500">
              Filter pending and approved transcripts by student, semester, session, or department.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <div>
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name, reg no, ID..."
                />
              </div>
            </div>

            <div>
              <Label>Semester</Label>
              <Input
                type="number"
                min={1}
                max={8}
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
                placeholder="All semesters"
              />
            </div>

            <div>
              <Label>Session</Label>
              <select
                value={sessionFilter}
                onChange={(e) => setSessionFilter(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">All sessions</option>
                {sessions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <Label>Department</Label>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-yellow-200 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-yellow-500" />
              Pending Approval
              <Badge className="ml-2 bg-yellow-500 text-white">
                {filteredPending.length}
              </Badge>
            </CardTitle>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={approveSelected}
                disabled={bulkApproving || selectedIds.length === 0}
              >
                Approve Selected
              </Button>

              <Button
                onClick={approveAllPending}
                disabled={bulkApproving || pending.length === 0}
                className="bg-green-600 text-white hover:bg-green-700"
              >
                Approve All
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {loadingList ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : filteredPending.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending transcripts found.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <input
                        type="checkbox"
                        checked={
                          filteredPending.length > 0 &&
                          selectedIds.length === filteredPending.length
                        }
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked
                              ? filteredPending.map((x) => x.transcript_id)
                              : []
                          )
                        }
                      />
                    </TableHead>
                    <TableHead>ID</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Reg #</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Sem</TableHead>
                    <TableHead>Session</TableHead>
                    <TableHead className="text-right">GPA</TableHead>
                    <TableHead className="text-right">CGPA</TableHead>
                    <TableHead>Generated</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredPending.map((t) => (
                    <TableRow key={t.transcript_id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(t.transcript_id)}
                          onChange={() => toggleSelection(t.transcript_id)}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs">{t.transcript_id}</TableCell>
                      <TableCell className="font-medium">{t.student_name}</TableCell>
                      <TableCell className="font-mono text-xs">{t.registration_number}</TableCell>
                      <TableCell>{t.department}</TableCell>
                      <TableCell>{t.semester}</TableCell>
                      <TableCell>{t.session}</TableCell>
                      <TableCell className="text-right font-semibold">{t.gpa ?? "—"}</TableCell>
                      <TableCell className="text-right font-semibold">{t.cgpa ?? "—"}</TableCell>
                      <TableCell>{t.result_date}</TableCell>
                      <TableCell>
                        <div className="table-actions">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openOfficialTranscript(t.transcript_id)}
                          >
                            <Eye className="mr-1 h-4 w-4" />
                            View
                          </Button>

                          <Button
                            size="sm"
                            onClick={() => handleApprove(t.transcript_id)}
                            disabled={approvingId === t.transcript_id}
                            className="bg-green-600 text-white hover:bg-green-700"
                          >
                            <CheckCircle className="mr-1 h-4 w-4" />
                            {approvingId === t.transcript_id ? "Approving..." : "Approve"}
                          </Button>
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

      <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            Approved Transcripts
            <Badge className="ml-2 bg-green-500 text-white">
              {filteredApproved.length}
            </Badge>
          </CardTitle>
        </CardHeader>

        <CardContent>
          {loadingList ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : filteredApproved.length === 0 ? (
            <p className="text-sm text-muted-foreground">No approved transcripts found.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Reg #</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Sem</TableHead>
                    <TableHead>Session</TableHead>
                    <TableHead className="text-right">GPA</TableHead>
                    <TableHead className="text-right">CGPA</TableHead>
                    <TableHead>Approved On</TableHead>
                    <TableHead>View</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredApproved.map((t) => (
                    <TableRow key={t.transcript_id}>
                      <TableCell className="font-mono text-xs">{t.transcript_id}</TableCell>
                      <TableCell className="font-medium">{t.student_name}</TableCell>
                      <TableCell className="font-mono text-xs">{t.registration_number}</TableCell>
                      <TableCell>{t.department}</TableCell>
                      <TableCell>{t.semester}</TableCell>
                      <TableCell>{t.session}</TableCell>
                      <TableCell className="text-right font-semibold text-green-600">
                        {t.gpa ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">{t.cgpa ?? "—"}</TableCell>
                      <TableCell className="text-green-600">{t.approved_at ?? "—"}</TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openOfficialTranscript(t.transcript_id)}
                        >
                          <Eye className="mr-1 h-4 w-4" />
                          View
                        </Button>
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

function TranscriptPreview({
  transcript,
  onOpen,
}: {
  transcript: GeneratedTranscript;
  onOpen: () => void;
}) {
  return (
    <div className="rounded-2xl border bg-background p-6">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <div className="text-xs uppercase tracking-wide text-muted-foreground">
            Transcript Preview
          </div>
          <h2 className="text-xl font-bold">Student #{transcript.student_id}</h2>
          <p className="text-sm text-muted-foreground">
            Semester {transcript.semester} — {transcript.session}
          </p>
        </div>

        {transcript.transcript_id && (
          <Button variant="outline" size="sm" onClick={onOpen}>
            <Eye className="mr-2 h-4 w-4" />
            View Official Transcript
          </Button>
        )}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatBox label="GPA" value={transcript.gpa} />
        <StatBox label="CGPA" value={transcript.cgpa} />
        <StatBox
          label="Credit Hours"
          value={`${transcript.earned_credit_hours ?? 0} / ${transcript.total_credit_hours ?? 0}`}
        />
        <StatBox
          label="Promoted"
          value={
            transcript.promoted
              ? `Yes → Sem ${transcript.new_current_semester}`
              : "No"
          }
        />
      </div>

      <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
        <p className="text-sm font-medium text-yellow-700">
          Pending approval — approve it from the pending list so the student can view it.
        </p>
      </div>
    </div>
  );
}

function OfficialTranscriptView({ detail }: { detail: TranscriptDetail }) {
  function handlePrint() {
    const printContent = document.getElementById(`admin-transcript-print-${detail.transcript_id}`);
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
          .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 16px; }
          .summary-card { border: 1px solid #ccc; padding: 10px; border-radius: 6px; }
          .summary-card .label { font-size: 11px; color: #555; }
          .summary-card .value { font-size: 16px; font-weight: bold; margin-top: 4px; }
          .footer { margin-top: 50px; display: flex; justify-content: space-between; font-size: 12px; }
          .sig-line { border-top: 1px solid #000; width: 180px; text-align: center; padding-top: 6px; }
          .note { text-align: center; font-size: 10px; margin-top: 30px; color: #555; }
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
    <div className="p-2">
      <div className="mb-4 flex justify-end">
        <Button variant="outline" size="sm" onClick={handlePrint}>
          <Printer className="mr-2 h-4 w-4" />
          Print Official Transcript
        </Button>
      </div>

      <div id={`admin-transcript-print-${detail.transcript_id}`}>
        <div className="header text-center border-b-2 pb-4 mb-5">
          <div className="university-name text-2xl font-bold tracking-wider">
            UNIVERSITY MANAGEMENT SYSTEM
          </div>
          <div className="doc-title text-sm font-semibold uppercase tracking-widest text-muted-foreground mt-1">
            Official Academic Transcript
          </div>
        </div>

        <div className="student-info grid grid-cols-2 gap-x-8 gap-y-2 text-sm mb-5">
          <div>
            <span className="label font-semibold">Student Name: </span>
            {detail.student_name}
          </div>
          <div>
            <span className="label font-semibold">Registration #: </span>
            {detail.registration_number}
          </div>
          <div>
            <span className="label font-semibold">Department: </span>
            {detail.department}
          </div>
          <div>
            <span className="label font-semibold">Email: </span>
            {detail.email}
          </div>
          <div>
            <span className="label font-semibold">Semester: </span>
            {detail.semester}
          </div>
          <div>
            <span className="label font-semibold">Session: </span>
            {detail.session}
          </div>
          <div>
            <span className="label font-semibold">Admission Date: </span>
            {detail.admission_date}
          </div>
          <div>
            <span className="label font-semibold">Result Date: </span>
            {detail.result_date}
          </div>
        </div>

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
              <TableRow key={`${s.subject_code}-${i}`}>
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
                <TableCell className="text-right">{Number(s.grade_point).toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="summary mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <SumCard label="GPA (This Semester)" value={detail.gpa ?? "—"} />
          <SumCard label="Cumulative GPA" value={detail.cgpa ?? "—"} />
          <SumCard
            label="Earned Credits"
            value={`${detail.earned_credit_hours} / ${detail.total_credit_hours}`}
          />
          <SumCard label="Approved On" value={detail.approved_at ?? "Pending"} />
        </div>

        <div className="footer mt-10 flex justify-between text-sm">
          <div className="text-center">
            <div className="sig-line border-t border-foreground w-44 mx-auto pt-2">
              Controller of Examinations
            </div>
          </div>
          <div className="text-center">
            <div className="sig-line border-t border-foreground w-44 mx-auto pt-2">
              Registrar
            </div>
          </div>
          <div className="text-center">
            <div className="sig-line border-t border-foreground w-44 mx-auto pt-2">
              Dean / HoD
            </div>
          </div>
        </div>

        <p className="note text-center text-xs text-muted-foreground mt-6">
          This is an official transcript generated by the University Management System.
          Any alteration renders it void.
        </p>
      </div>
    </div>
  );
}

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <Card className="rounded-3xl border border-white/60 bg-white/80 shadow-xl backdrop-blur-xl">
      <CardContent className="pt-6">
        <p className="text-sm font-semibold text-slate-500">{title}</p>
        <h2 className="mt-2 text-4xl font-black text-slate-950">{value}</h2>
      </CardContent>
    </Card>
  );
}

function StatBox({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="rounded-xl border bg-gradient-to-br from-primary/10 to-chart-2/10 p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold">
        {(value as React.ReactNode) ?? "—"}
      </div>
    </div>
  );
}

function SumCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="summary-card rounded-lg border bg-muted/30 p-3 text-sm">
      <div className="label text-xs text-muted-foreground mb-1">{label}</div>
      <div className="value font-bold text-lg">{value}</div>
    </div>
  );
}
