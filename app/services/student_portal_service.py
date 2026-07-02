from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.student import Student
from app.models.user import User
from app.models.enrollment import Enrollment
from app.models.subject import Subject
from app.models.marks import Marks
from app.models.transcript import Transcript


def get_logged_in_student(db: Session, current_user: User):
    student = (
        db.query(Student)
        .filter(Student.user_id == current_user.user_id)
        .first()
    )

    if not student:
        raise HTTPException(
            status_code=403,
            detail="Only students can access this resource"
        )

    return student


def get_my_profile(db: Session, current_user: User):
    student = get_logged_in_student(db, current_user)

    return {
        "user_id": current_user.user_id,
        "student_id": student.student_id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "phone": current_user.phone,
        "address": current_user.address,
        "gender": current_user.gender,
        "date_of_birth": current_user.date_of_birth,
        "registration_number": student.registration_number,
        "department": student.department,
        "current_semester": student.current_semester,
        "admission_date": student.admission_date,
        "status": current_user.status
    }


def get_my_subjects(db: Session, current_user: User):
    student = get_logged_in_student(db, current_user)

    records = (
        db.query(Enrollment, Subject)
        .join(Subject, Enrollment.subject_id == Subject.subject_id)
        .filter(
            Enrollment.student_id == student.student_id,
            Enrollment.status == "Active"
        )
        .all()
    )

    return [
        {
            "enrollment_id": enrollment.enrollment_id,
            "subject_id": subject.subject_id,
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "credit_hours": subject.credit_hours,
            "semester": enrollment.semester,
            "session": enrollment.session,
            "enrollment_date": enrollment.enrollment_date,
            "status": enrollment.status
        }
        for enrollment, subject in records
    ]


def get_my_current_subjects(db: Session, current_user: User):
    student = get_logged_in_student(db, current_user)

    records = (
        db.query(Enrollment, Subject)
        .join(Subject, Enrollment.subject_id == Subject.subject_id)
        .filter(
            Enrollment.student_id == student.student_id,
            Enrollment.semester == student.current_semester,
            Enrollment.status == "Active"
        )
        .all()
    )

    return [
        {
            "subject_id": subject.subject_id,
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "credit_hours": subject.credit_hours,
            "semester": enrollment.semester,
            "session": enrollment.session
        }
        for enrollment, subject in records
    ]


def get_my_marks(db: Session, current_user: User):
    student = get_logged_in_student(db, current_user)

    records = (
        db.query(Marks, Subject)
        .join(Subject, Marks.subject_id == Subject.subject_id)
        .filter(Marks.student_id == student.student_id)
        .all()
    )

    return [
        {
            "marks_id": marks.marks_id,
            "subject_id": subject.subject_id,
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
            "last_updated": marks.last_updated
        }
        for marks, subject in records
    ]


def get_my_transcript(db: Session, current_user: User):
    """
    UPDATED: students can only see APPROVED transcripts.
    Pending/unapproved transcripts are hidden from the student.
    """
    student = get_logged_in_student(db, current_user)

    transcripts = (
        db.query(Transcript)
        .filter(
            Transcript.student_id == student.student_id,
            Transcript.is_approved == True          # ← only approved ones
        )
        .order_by(Transcript.semester)
        .all()
    )

    return [
        {
            "transcript_id": transcript.transcript_id,
            "semester": transcript.semester,
            "session": transcript.session,
            "gpa": float(transcript.gpa) if transcript.gpa is not None else None,
            "cgpa": float(transcript.cgpa) if transcript.cgpa is not None else None,
            "total_credit_hours": transcript.total_credit_hours,
            "earned_credit_hours": transcript.earned_credit_hours,
            "result_date": transcript.result_date,
            "is_approved": transcript.is_approved,
            "approved_at": transcript.approved_at
        }
        for transcript in transcripts
    ]