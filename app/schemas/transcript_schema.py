from pydantic import BaseModel
from typing import Optional
from datetime import date


# ── Generate ─────────────────────────────────────────────────────────────────

class GenerateStudentTranscript(BaseModel):
    student_id: int
    semester: int
    session: str


class GenerateSemesterTranscript(BaseModel):
    semester: int
    session: str


# ── Approval ──────────────────────────────────────────────────────────────────

class ApproveTranscript(BaseModel):
    transcript_id: int


# ── Response shapes (optional, for type hints) ────────────────────────────────

class TranscriptOut(BaseModel):
    transcript_id: int
    student_id: int
    semester: int
    session: str
    gpa: Optional[float]
    cgpa: Optional[float]
    total_credit_hours: Optional[int]
    earned_credit_hours: Optional[int]
    result_date: Optional[date]
    is_approved: bool
    approved_at: Optional[date]

    class Config:
        from_attributes = True