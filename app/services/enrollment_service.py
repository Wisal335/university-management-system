from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.enrollment import Enrollment
from app.models.student import Student
from app.models.user import User
from app.models.subject import Subject


def create_enrollment(db: Session, request):

    student = (
        db.query(Student)
        .filter(Student.student_id == request.student_id)
        .first()
    )

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    user = (
        db.query(User)
        .filter(User.user_id == student.user_id)
        .first()
    )

    if user.status != "Active":
        raise HTTPException(
            status_code=400,
            detail="Cannot enroll inactive student"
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
            detail="Cannot enroll student in inactive subject"
        )
    
    if request.semester != subject.semester:
        raise HTTPException(
            status_code=400,
            detail=f"This subject belongs to semester {subject.semester}"
        )

    if request.semester > student.current_semester:
        raise HTTPException(
            status_code=400,
            detail="Student cannot be enrolled in a future semester"
        )

    if request.semester < 1 or request.semester > 8:
        raise HTTPException(
            status_code=400,
            detail="Semester must be between 1 and 8"
        )

    existing_enrollment = (
        db.query(Enrollment)
        .filter(
            Enrollment.student_id == request.student_id,
            Enrollment.subject_id == request.subject_id,
            Enrollment.semester == request.semester,
            Enrollment.session == request.session
        )
        .first()
    )

    if existing_enrollment:
        raise HTTPException(
            status_code=400,
            detail="Student is already enrolled in this subject for this semester and session"
        )

    enrollment = Enrollment(
        student_id=request.student_id,
        subject_id=request.subject_id,
        semester=request.semester,
        session=request.session,
        enrollment_date=request.enrollment_date,
        status=request.status
    )

    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)

    return {
        "message": "Student enrolled successfully",
        "enrollment_id": enrollment.enrollment_id,
        "student_id": enrollment.student_id,
        "subject_id": enrollment.subject_id,
        "semester": enrollment.semester,
        "session": enrollment.session
    }


def get_all_enrollments(db: Session):
    records = (
        db.query(Enrollment, Student, User, Subject)
        .join(Student, Enrollment.student_id == Student.student_id)
        .join(User, Student.user_id == User.user_id)
        .join(Subject, Enrollment.subject_id == Subject.subject_id)
        .all()
    )

    return [
        {
            "enrollment_id": enrollment.enrollment_id,
            "student_id": student.student_id,
            "student_name": user.full_name,
            "registration_number": student.registration_number,
            "subject_id": subject.subject_id,
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "semester": enrollment.semester,
            "session": enrollment.session,
            "enrollment_date": enrollment.enrollment_date,
            "status": enrollment.status
        }
        for enrollment, student, user, subject in records
    ]

def _get_enrollment(db: Session, enrollment_id: int):
    enrollment = db.query(Enrollment).filter(Enrollment.enrollment_id == enrollment_id).first()
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment


def activate_enrollment(db: Session, enrollment_id: int):
    enrollment = _get_enrollment(db, enrollment_id)
    enrollment.status = "Active"
    db.commit(); db.refresh(enrollment)
    return {"message": "Enrollment activated successfully", "enrollment_id": enrollment_id, "status": enrollment.status}


def deactivate_enrollment(db: Session, enrollment_id: int):
    enrollment = _get_enrollment(db, enrollment_id)
    enrollment.status = "Inactive"
    db.commit(); db.refresh(enrollment)
    return {"message": "Enrollment deactivated successfully", "enrollment_id": enrollment_id, "status": enrollment.status}


def delete_enrollment_permanently(db: Session, enrollment_id: int):
    enrollment = _get_enrollment(db, enrollment_id)
    db.delete(enrollment)
    db.commit()
    return {"message": "Enrollment deleted permanently", "enrollment_id": enrollment_id}
