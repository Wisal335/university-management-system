from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.oauth2 import get_current_user

from app.models.user import User
from app.models.student import Student
from app.models.teacher import Teacher
from app.models.subject import Subject
from app.models.department import Department
from app.models.academic_session import AcademicSession

from app.schemas.enrollment_schema import EnrollmentCreate
from app.schemas.teacher_assignment_schema import TeacherAssignmentCreate

from app.services.enrollment_service import create_enrollment, get_all_enrollments, activate_enrollment, deactivate_enrollment, delete_enrollment_permanently
from app.services.teacher_assignment_service import (
    create_teacher_assignment,
    get_all_teacher_assignments,
    activate_teacher_assignment,
    deactivate_teacher_assignment,
    delete_teacher_assignment_permanently
)

router = APIRouter(
    prefix="/academic",
    tags=["Academic"]
)


def admin_only(current_user: User):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admin can perform this action"
        )


@router.post("/enrollments")
def add_enrollment(
    request: EnrollmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return create_enrollment(db, request)


@router.post("/teacher-assignments")
def add_teacher_assignment(
    request: TeacherAssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return create_teacher_assignment(db, request)


@router.get("/enrollments")
def view_enrollments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return get_all_enrollments(db)


@router.get("/teacher-assignments")
def view_teacher_assignments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return get_all_teacher_assignments(db)


@router.get("/dropdown/students")
def dropdown_students(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)

    records = (
        db.query(Student, User)
        .join(User, Student.user_id == User.user_id)
        .filter(User.status == "Active")
        .order_by(Student.student_id.asc())
        .all()
    )

    return [
        {
            "student_id": student.student_id,
            "full_name": user.full_name,
            "registration_number": student.registration_number,
            "department": student.department,
            "current_semester": student.current_semester,
            "label": f"{student.registration_number} - {user.full_name}"
        }
        for student, user in records
    ]


@router.get("/dropdown/teachers")
def dropdown_teachers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)

    records = (
        db.query(Teacher, User)
        .join(User, Teacher.user_id == User.user_id)
        .filter(User.status == "Active")
        .order_by(Teacher.teacher_id.asc())
        .all()
    )

    return [
        {
            "teacher_id": teacher.teacher_id,
            "full_name": user.full_name,
            "department": teacher.department,
            "label": f"{user.full_name} - {teacher.department}"
        }
        for teacher, user in records
    ]


@router.get("/dropdown/subjects")
def dropdown_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)

    subjects = (
        db.query(Subject)
        .filter(Subject.status == "Active")
        .order_by(Subject.subject_id.asc())
        .all()
    )

    return [
        {
            "subject_id": subject.subject_id,
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "semester": subject.semester,
            "credit_hours": subject.credit_hours,
            "label": f"{subject.subject_code} - {subject.subject_name} (Sem {subject.semester})"
        }
        for subject in subjects
    ]


@router.get("/departments")
def get_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)

    departments = (
        db.query(Department)
        .filter(Department.status == "Active")
        .order_by(Department.department_name.asc())
        .all()
    )

    return [
        {
            "department_id": d.department_id,
            "department_name": d.department_name,
            "department_code": d.department_code,
            "label": f"{d.department_name} ({d.department_code})"
        }
        for d in departments
    ]


@router.get("/sessions")
def get_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)

    sessions = (
        db.query(AcademicSession)
        .filter(AcademicSession.status == "Active")
        .order_by(AcademicSession.session_name.asc())
        .all()
    )

    return [
        {
            "session_id": s.session_id,
            "session_name": s.session_name,
            "label": s.session_name
        }
        for s in sessions
    ]


@router.patch("/enrollments/{enrollment_id}/activate")
def activate_enrollment_record(enrollment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return activate_enrollment(db, enrollment_id)


@router.patch("/enrollments/{enrollment_id}/deactivate")
def deactivate_enrollment_record(enrollment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return deactivate_enrollment(db, enrollment_id)


@router.delete("/enrollments/{enrollment_id}")
def delete_enrollment_record(enrollment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return delete_enrollment_permanently(db, enrollment_id)


@router.patch("/teacher-assignments/{assignment_id}/activate")
def activate_assignment_record(assignment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return activate_teacher_assignment(db, assignment_id)


@router.patch("/teacher-assignments/{assignment_id}/deactivate")
def deactivate_assignment_record(assignment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return deactivate_teacher_assignment(db, assignment_id)


@router.delete("/teacher-assignments/{assignment_id}")
def delete_assignment_record(assignment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return delete_teacher_assignment_permanently(db, assignment_id)
