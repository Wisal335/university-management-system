from datetime import date
from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.models.user import User
from app.models.student import Student
from app.models.transcript import Transcript

from app.models.marks import Marks
from app.models.teacher import Teacher
from app.models.subject import Subject
from app.models.enrollment import Enrollment
from app.models.teacher_assignment import TeacherAssignment
from app.utils.helper import calculate_grade


def create_marks(db: Session, request, current_user):

    teacher = (
        db.query(Teacher)
        .filter(Teacher.user_id == current_user.user_id)
        .first()
    )

    if not teacher:
        raise HTTPException(
            status_code=403,
            detail="Only teachers can enter marks"
        )

    subject = (
        db.query(Subject)
        .filter(Subject.subject_id == request.subject_id)
        .first()
    )

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found"
        )

    if subject.status != "Active":
        raise HTTPException(
            status_code=400,
            detail="Cannot enter marks for inactive subject"
        )

    assignment = (
        db.query(TeacherAssignment)
        .filter(
            TeacherAssignment.teacher_id == teacher.teacher_id,
            TeacherAssignment.subject_id == request.subject_id,
            TeacherAssignment.semester == request.semester,
            TeacherAssignment.session == request.session,
            TeacherAssignment.status == "Active"
        )
        .first()
    )

    if not assignment:
        raise HTTPException(
            status_code=403,
            detail="You are not assigned to this subject"
        )

    enrollment = (
        db.query(Enrollment)
        .filter(
            Enrollment.student_id == request.student_id,
            Enrollment.subject_id == request.subject_id,
            Enrollment.semester == request.semester,
            Enrollment.session == request.session,
            Enrollment.status == "Active"
        )
        .first()
    )

    if not enrollment:
        raise HTTPException(
            status_code=403,
            detail="Student is not enrolled in this subject"
        )

    if request.internal_obtained < 0:
        raise HTTPException(
            status_code=400,
            detail="Internal marks cannot be negative"
        )

    if request.mid_obtained < 0:
        raise HTTPException(
            status_code=400,
            detail="Mid marks cannot be negative"
        )

    if request.final_obtained < 0:
        raise HTTPException(
            status_code=400,
            detail="Final marks cannot be negative"
        )

    if request.internal_obtained > subject.internal_total:
        raise HTTPException(
            status_code=400,
            detail=f"Internal marks cannot exceed {subject.internal_total}"
        )

    if request.mid_obtained > subject.mid_total:
        raise HTTPException(
            status_code=400,
            detail=f"Mid marks cannot exceed {subject.mid_total}"
        )

    if request.final_obtained > subject.final_total:
        raise HTTPException(
            status_code=400,
            detail=f"Final marks cannot exceed {subject.final_total}"
        )

    existing_marks = (
        db.query(Marks)
        .filter(
            Marks.student_id == request.student_id,
            Marks.subject_id == request.subject_id,
            Marks.semester == request.semester,
            Marks.session == request.session
        )
        .first()
    )

    if existing_marks:
        raise HTTPException(
            status_code=400,
            detail="Marks already exist for this student and subject"
        )

    total = (
        request.internal_obtained
        + request.mid_obtained
        + request.final_obtained
    )

    grade = calculate_grade(float(total))

    marks = Marks(
        student_id=request.student_id,
        subject_id=request.subject_id,
        teacher_id=teacher.teacher_id,
        semester=request.semester,
        session=request.session,
        internal_obtained=request.internal_obtained,
        mid_obtained=request.mid_obtained,
        final_obtained=request.final_obtained,
        total_obtained=total,
        grade=grade,
        entry_date=request.entry_date,
        last_updated=date.today()
    )

    db.add(marks)
    db.commit()
    db.refresh(marks)

    return marks

def _get_teacher_or_403(db: Session, current_user):
    teacher = db.query(Teacher).filter(Teacher.user_id == current_user.user_id).first()

    if not teacher:
        raise HTTPException(status_code=403, detail="Only teachers can perform this action")

    return teacher


def _ensure_transcript_not_generated(db: Session, marks: Marks):
    transcript = (
        db.query(Transcript)
        .filter(
            Transcript.student_id == marks.student_id,
            Transcript.semester == marks.semester,
            Transcript.session == marks.session
        )
        .first()
    )

    if transcript:
        raise HTTPException(
            status_code=400,
            detail="Marks cannot be edited or deleted because transcript has already been generated"
        )


def get_teacher_marks(db: Session, current_user):
    teacher = _get_teacher_or_403(db, current_user)

    rows = (
        db.query(Marks, Student, User, Subject)
        .join(Student, Marks.student_id == Student.student_id)
        .join(User, Student.user_id == User.user_id)
        .join(Subject, Marks.subject_id == Subject.subject_id)
        .filter(Marks.teacher_id == teacher.teacher_id)
        .order_by(Marks.semester.desc(), Marks.last_updated.desc())
        .all()
    )

    result = []

    for marks, student, user, subject in rows:
        transcript = (
            db.query(Transcript)
            .filter(
                Transcript.student_id == marks.student_id,
                Transcript.semester == marks.semester,
                Transcript.session == marks.session
            )
            .first()
        )

        result.append({
            "marks_id": marks.marks_id,
            "student_id": marks.student_id,
            "student_name": user.full_name,
            "registration_number": student.registration_number,
            "subject_id": marks.subject_id,
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "semester": marks.semester,
            "session": marks.session,
            "internal_obtained": float(marks.internal_obtained),
            "mid_obtained": float(marks.mid_obtained),
            "final_obtained": float(marks.final_obtained),
            "total_obtained": float(marks.total_obtained),
            "grade": marks.grade,
            "entry_date": marks.entry_date,
            "last_updated": marks.last_updated,
            "is_locked": transcript is not None,
            "lock_reason": "Transcript generated" if transcript else None
        })

    return result


def update_marks(db: Session, marks_id: int, request, current_user):
    teacher = _get_teacher_or_403(db, current_user)

    marks = (
        db.query(Marks)
        .filter(
            Marks.marks_id == marks_id,
            Marks.teacher_id == teacher.teacher_id
        )
        .first()
    )

    if not marks:
        raise HTTPException(status_code=404, detail="Marks record not found")

    _ensure_transcript_not_generated(db, marks)

    subject = db.query(Subject).filter(Subject.subject_id == marks.subject_id).first()

    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    if request.internal_obtained < 0 or request.mid_obtained < 0 or request.final_obtained < 0:
        raise HTTPException(status_code=400, detail="Marks cannot be negative")

    if request.internal_obtained > subject.internal_total:
        raise HTTPException(status_code=400, detail=f"Internal marks cannot exceed {subject.internal_total}")

    if request.mid_obtained > subject.mid_total:
        raise HTTPException(status_code=400, detail=f"Mid marks cannot exceed {subject.mid_total}")

    if request.final_obtained > subject.final_total:
        raise HTTPException(status_code=400, detail=f"Final marks cannot exceed {subject.final_total}")

    total = request.internal_obtained + request.mid_obtained + request.final_obtained
    grade = calculate_grade(float(total))

    marks.internal_obtained = request.internal_obtained
    marks.mid_obtained = request.mid_obtained
    marks.final_obtained = request.final_obtained
    marks.total_obtained = total
    marks.grade = grade
    marks.last_updated = date.today()

    if request.entry_date:
        marks.entry_date = request.entry_date

    db.commit()
    db.refresh(marks)

    return {
        "message": "Marks updated successfully",
        "marks_id": marks.marks_id,
        "total_obtained": float(marks.total_obtained),
        "grade": marks.grade
    }


def delete_marks(db: Session, marks_id: int, current_user):
    teacher = _get_teacher_or_403(db, current_user)

    marks = (
        db.query(Marks)
        .filter(
            Marks.marks_id == marks_id,
            Marks.teacher_id == teacher.teacher_id
        )
        .first()
    )

    if not marks:
        raise HTTPException(status_code=404, detail="Marks record not found")

    _ensure_transcript_not_generated(db, marks)

    db.delete(marks)
    db.commit()

    return {
        "message": "Marks deleted successfully",
        "marks_id": marks_id
    }