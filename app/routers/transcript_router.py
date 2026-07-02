from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.oauth2 import get_current_user
from app.models.user import User
from app.schemas.bulk_action_schema import TranscriptBulkApprove

from app.schemas.transcript_schema import (
    GenerateStudentTranscript,
    GenerateSemesterTranscript,
    ApproveTranscript
)

from app.services.transcript_service import (
    generate_student_transcript,
    generate_semester_transcript,
    approve_transcript,
    approve_selected_transcripts,
    approve_all_pending_transcripts,
    get_all_transcripts_admin,
    get_transcript_detail
)


router = APIRouter(
    prefix="/transcript",
    tags=["Transcript"]
)


# ── Admin: generate ───────────────────────────────────────────────────────────

@router.post("/generate-student")
def generate_for_student(
    request: GenerateStudentTranscript,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role.lower() != "admin":
        raise HTTPException(status_code=403, detail="Only admin can generate transcript")
    return generate_student_transcript(db, request)


@router.post("/generate-semester")
def generate_for_semester(
    request: GenerateSemesterTranscript,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role.lower() != "admin":
        raise HTTPException(status_code=403, detail="Only admin can generate semester transcripts")
    return generate_semester_transcript(db, request)


# ── Admin: view all transcripts (pending + approved) ─────────────────────────

@router.get("/all")
def list_all_transcripts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role.lower() != "admin":
        raise HTTPException(status_code=403, detail="Only admin can view all transcripts")
    return get_all_transcripts_admin(db)


# ── Admin: approve a transcript ───────────────────────────────────────────────

@router.post("/approve/{transcript_id}")
def approve(
    transcript_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role.lower() != "admin":
        raise HTTPException(status_code=403, detail="Only admin can approve transcripts")
    return approve_transcript(db, transcript_id, current_user)


# ── Admin/Student: get full detail of one transcript ─────────────────────────

@router.get("/detail/{transcript_id}")
def transcript_detail(
    transcript_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    detail = get_transcript_detail(db, transcript_id)

    # Students can only see their own APPROVED transcripts
    if current_user.role == "student":
        from app.models.student import Student
        student = (
            db.query(Student)
            .filter(Student.user_id == current_user.user_id)
            .first()
        )
        if not student or detail["student_id"] != student.student_id:
            raise HTTPException(status_code=403, detail="Access denied")
        if not detail["is_approved"]:
            raise HTTPException(
                status_code=403,
                detail="This transcript has not been approved by admin yet"
            )

    return detail


@router.post("/approve-selected")
def approve_selected(request: TranscriptBulkApprove, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role.lower() != "admin":
        raise HTTPException(status_code=403, detail="Only admin can approve transcripts")
    return approve_selected_transcripts(db, request.transcript_ids, current_user)


@router.post("/approve-all")
def approve_all_pending(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role.lower() != "admin":
        raise HTTPException(status_code=403, detail="Only admin can approve transcripts")
    return approve_all_pending_transcripts(db, current_user)
