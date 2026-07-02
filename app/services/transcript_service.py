from datetime import date
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.student import Student
from app.models.enrollment import Enrollment
from app.models.subject import Subject
from app.models.marks import Marks
from app.models.transcript import Transcript
from app.utils.helper import grade_to_point


PROMOTION_GPA = 1.00


# ─────────────────────────────────────────────────────────────────────────────
# GENERATE  (unchanged logic, CGPA calculation fixed)
# ─────────────────────────────────────────────────────────────────────────────

def generate_student_transcript(db: Session, request):

    student = (
        db.query(Student)
        .filter(Student.student_id == request.student_id)
        .first()
    )

    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    user = (
        db.query(User)
        .filter(User.user_id == student.user_id)
        .first()
    )

    if not user:
        raise HTTPException(status_code=404, detail="Student user account not found")

    if user.status != "Active":
        raise HTTPException(status_code=400, detail="Cannot generate transcript for inactive student")

    if request.semester < 1 or request.semester > 8:
        raise HTTPException(status_code=400, detail="Semester must be between 1 and 8")

    existing_transcript = (
        db.query(Transcript)
        .filter(
            Transcript.student_id == request.student_id,
            Transcript.semester == request.semester,
            Transcript.session == request.session
        )
        .first()
    )

    if existing_transcript:
        raise HTTPException(
            status_code=400,
            detail="Transcript already generated for this student and semester"
        )

    enrollments = (
        db.query(Enrollment)
        .filter(
            Enrollment.student_id == request.student_id,
            Enrollment.semester == request.semester,
            Enrollment.session == request.session,
            Enrollment.status == "Active"
        )
        .all()
    )

    if not enrollments:
        raise HTTPException(
            status_code=404,
            detail="No active enrollments found for this student in this semester"
        )

    total_quality_points = 0.0
    total_credit_hours = 0
    earned_credit_hours = 0
    subject_results = []

    for enrollment in enrollments:
        subject = (
            db.query(Subject)
            .filter(Subject.subject_id == enrollment.subject_id)
            .first()
        )

        if not subject:
            raise HTTPException(
                status_code=404,
                detail=f"Subject not found for subject_id {enrollment.subject_id}"
            )

        marks = (
            db.query(Marks)
            .filter(
                Marks.student_id == request.student_id,
                Marks.subject_id == enrollment.subject_id,
                Marks.semester == request.semester,
                Marks.session == request.session
            )
            .first()
        )

        if not marks:
            raise HTTPException(
                status_code=400,
                detail=f"Marks missing for subject_id {enrollment.subject_id}"
            )

        grade_point = grade_to_point(marks.grade)
        quality_points = grade_point * subject.credit_hours

        total_quality_points += quality_points
        total_credit_hours += subject.credit_hours

        if marks.grade != "F":
            earned_credit_hours += subject.credit_hours

        subject_results.append({
            "subject_id": subject.subject_id,
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "credit_hours": subject.credit_hours,
            "internal_obtained": float(marks.internal_obtained) if marks.internal_obtained else 0,
            "mid_obtained": float(marks.mid_obtained) if marks.mid_obtained else 0,
            "final_obtained": float(marks.final_obtained) if marks.final_obtained else 0,
            "total_obtained": float(marks.total_obtained),
            "grade": marks.grade,
            "grade_point": grade_point
        })

    if total_credit_hours == 0:
        raise HTTPException(status_code=400, detail="Total credit hours cannot be zero")

    gpa = round(total_quality_points / total_credit_hours, 2)

    # ── CGPA FIX: use stored quality points from previous transcripts ──────────
    # We store quality_points = gpa × total_credit_hours for each past semester
    # so we can sum them correctly without double-weighting.
    previous_transcripts = (
        db.query(Transcript)
        .filter(Transcript.student_id == request.student_id)
        .all()
    )

    previous_quality_points = 0.0
    previous_credit_hours = 0

    for t in previous_transcripts:
        if t.gpa is not None and t.total_credit_hours is not None:
            # quality_points for that semester = gpa × credit_hours
            previous_quality_points += float(t.gpa) * t.total_credit_hours
            previous_credit_hours += t.total_credit_hours

    all_quality_points = previous_quality_points + total_quality_points
    all_credit_hours = previous_credit_hours + total_credit_hours

    cgpa = round(all_quality_points / all_credit_hours, 2)
    # ──────────────────────────────────────────────────────────────────────────

    # New transcript is_approved = False by default (admin must approve)
    transcript = Transcript(
        student_id=request.student_id,
        semester=request.semester,
        session=request.session,
        gpa=gpa,
        cgpa=cgpa,
        total_credit_hours=total_credit_hours,
        earned_credit_hours=earned_credit_hours,
        result_date=date.today(),
        is_approved=False,
        approved_by=None,
        approved_at=None
    )

    db.add(transcript)

    has_failed_subject = any(item["grade"] == "F" for item in subject_results)
    promoted = False

    if (
        gpa >= PROMOTION_GPA
        and not has_failed_subject
        and student.current_semester == request.semester
        and student.current_semester < 8
    ):
        student.current_semester += 1
        promoted = True

    db.commit()
    db.refresh(transcript)

    return {
        "message": "Transcript generated successfully. Pending admin approval.",
        "transcript_id": transcript.transcript_id,
        "student_id": student.student_id,
        "semester": request.semester,
        "session": request.session,
        "subjects": subject_results,
        "gpa": gpa,
        "cgpa": cgpa,
        "total_credit_hours": total_credit_hours,
        "earned_credit_hours": earned_credit_hours,
        "promoted": promoted,
        "new_current_semester": student.current_semester,
        "is_approved": False
    }


def generate_semester_transcript(db: Session, request):

    if request.semester < 1 or request.semester > 8:
        raise HTTPException(status_code=400, detail="Semester must be between 1 and 8")

    student_rows = (
        db.query(Enrollment.student_id)
        .filter(
            Enrollment.semester == request.semester,
            Enrollment.session == request.session,
            Enrollment.status == "Active"
        )
        .distinct()
        .all()
    )

    if not student_rows:
        raise HTTPException(status_code=404, detail="No students found for this semester/session")

    results = []

    for row in student_rows:
        student_id = row[0]
        fake_request = _GenerateRequest(
            student_id=student_id,
            semester=request.semester,
            session=request.session
        )

        try:
            result = generate_student_transcript(db, fake_request)
            results.append(result)
        except HTTPException as e:
            results.append({"student_id": student_id, "error": e.detail})

    return {
        "message": "Semester transcript process completed",
        "semester": request.semester,
        "session": request.session,
        "results": results
    }


# ─────────────────────────────────────────────────────────────────────────────
# APPROVE  (NEW)
# ─────────────────────────────────────────────────────────────────────────────

def approve_transcript(db: Session, transcript_id: int, current_user):
    """Admin approves a transcript — after this the student can view it."""

    transcript = (
        db.query(Transcript)
        .filter(Transcript.transcript_id == transcript_id)
        .first()
    )

    if not transcript:
        raise HTTPException(status_code=404, detail="Transcript not found")

    if transcript.is_approved:
        raise HTTPException(status_code=400, detail="Transcript is already approved")

    transcript.is_approved = True
    transcript.approved_by = current_user.user_id
    transcript.approved_at = date.today()

    db.commit()
    db.refresh(transcript)

    return {
        "message": "Transcript approved successfully. Student can now view it.",
        "transcript_id": transcript.transcript_id,
        "student_id": transcript.student_id,
        "semester": transcript.semester,
        "session": transcript.session,
        "is_approved": True,
        "approved_at": transcript.approved_at
    }


def get_all_transcripts_admin(db: Session):
    """Admin: get ALL transcripts (approved and pending) with student name."""

    rows = (
        db.query(Transcript, Student, User)
        .join(Student, Transcript.student_id == Student.student_id)
        .join(User, Student.user_id == User.user_id)
        .order_by(Transcript.is_approved.asc(), Transcript.result_date.desc())
        .all()
    )

    return [
        {
            "transcript_id": t.transcript_id,
            "student_id": t.student_id,
            "student_name": u.full_name,
            "registration_number": s.registration_number,
            "department": s.department,
            "semester": t.semester,
            "session": t.session,
            "gpa": float(t.gpa) if t.gpa is not None else None,
            "cgpa": float(t.cgpa) if t.cgpa is not None else None,
            "total_credit_hours": t.total_credit_hours,
            "earned_credit_hours": t.earned_credit_hours,
            "result_date": t.result_date,
            "is_approved": t.is_approved,
            "approved_at": t.approved_at
        }
        for t, s, u in rows
    ]


def get_transcript_detail(db: Session, transcript_id: int):
    """Get full transcript detail (subjects + marks) — used for PDF view."""

    transcript = (
        db.query(Transcript)
        .filter(Transcript.transcript_id == transcript_id)
        .first()
    )

    if not transcript:
        raise HTTPException(status_code=404, detail="Transcript not found")

    student = (
        db.query(Student)
        .filter(Student.student_id == transcript.student_id)
        .first()
    )

    user = (
        db.query(User)
        .filter(User.user_id == student.user_id)
        .first()
    )

    # Get marks for this semester/session
    marks_rows = (
        db.query(Marks, Subject)
        .join(Subject, Marks.subject_id == Subject.subject_id)
        .filter(
            Marks.student_id == transcript.student_id,
            Marks.semester == transcript.semester,
            Marks.session == transcript.session
        )
        .all()
    )

    subjects = [
        {
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "credit_hours": subject.credit_hours,
            "internal_obtained": float(marks.internal_obtained) if marks.internal_obtained else 0,
            "mid_obtained": float(marks.mid_obtained) if marks.mid_obtained else 0,
            "final_obtained": float(marks.final_obtained) if marks.final_obtained else 0,
            "total_obtained": float(marks.total_obtained),
            "grade": marks.grade,
            "grade_point": grade_to_point(marks.grade)
        }
        for marks, subject in marks_rows
    ]

    return {
        "transcript_id": transcript.transcript_id,
        "student_id": student.student_id,
        "student_name": user.full_name,
        "registration_number": student.registration_number,
        "department": student.department,
        "email": user.email,
        "admission_date": student.admission_date,
        "semester": transcript.semester,
        "session": transcript.session,
        "gpa": float(transcript.gpa) if transcript.gpa else None,
        "cgpa": float(transcript.cgpa) if transcript.cgpa else None,
        "total_credit_hours": transcript.total_credit_hours,
        "earned_credit_hours": transcript.earned_credit_hours,
        "result_date": transcript.result_date,
        "is_approved": transcript.is_approved,
        "approved_at": transcript.approved_at,
        "subjects": subjects
    }


# ─────────────────────────────────────────────────────────────────────────────
# Internal helper
# ─────────────────────────────────────────────────────────────────────────────

class _GenerateRequest:
    def __init__(self, student_id: int, semester: int, session: str):
        self.student_id = student_id
        self.semester = semester
        self.session = session

def approve_selected_transcripts(db: Session, transcript_ids: list[int], current_user):
    approved, errors = [], []
    for transcript_id in transcript_ids:
        try:
            result = approve_transcript(db, transcript_id, current_user)
            approved.append(result)
        except HTTPException as e:
            db.rollback()
            errors.append({"transcript_id": transcript_id, "error": e.detail})
        except Exception as e:
            db.rollback()
            errors.append({"transcript_id": transcript_id, "error": str(e)})
    return {"message": "Selected transcript approval completed", "approved_count": len(approved), "error_count": len(errors), "approved": approved, "errors": errors}


def approve_all_pending_transcripts(db: Session, current_user):
    pending_ids = [row[0] for row in db.query(Transcript.transcript_id).filter(Transcript.is_approved == False).all()]
    return approve_selected_transcripts(db, pending_ids, current_user)
