from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.teacher_assignment import TeacherAssignment
from app.models.teacher import Teacher
from app.models.user import User
from app.models.subject import Subject


def create_teacher_assignment(db: Session, request):

    teacher = (
        db.query(Teacher)
        .filter(Teacher.teacher_id == request.teacher_id)
        .first()
    )

    if not teacher:
        raise HTTPException(
            status_code=404,
            detail="Teacher not found"
        )

    teacher_user = (
        db.query(User)
        .filter(User.user_id == teacher.user_id)
        .first()
    )

    if not teacher_user:
        raise HTTPException(
            status_code=404,
            detail="Teacher user account not found"
        )

    if teacher_user.status != "Active":
        raise HTTPException(
            status_code=400,
            detail="Cannot assign inactive teacher"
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
            detail="Cannot assign inactive subject"
        )

    if request.semester < 1 or request.semester > 8:
        raise HTTPException(
            status_code=400,
            detail="Semester must be between 1 and 8"
        )

    if request.semester != subject.semester:
        raise HTTPException(
            status_code=400,
            detail=f"This subject belongs to semester {subject.semester}"
        )

    existing_assignment = (
        db.query(TeacherAssignment)
        .filter(
            TeacherAssignment.subject_id == request.subject_id,
            TeacherAssignment.semester == request.semester,
            TeacherAssignment.session == request.session,
            TeacherAssignment.status == "Active"
        )
        .first()
    )

    if existing_assignment:
        raise HTTPException(
            status_code=400,
            detail="This subject is already assigned to a teacher for this semester and session"
        )

    assignment = TeacherAssignment(
        teacher_id=request.teacher_id,
        subject_id=request.subject_id,
        semester=request.semester,
        session=request.session,
        assignment_date=request.assignment_date,
        status=request.status
    )

    db.add(assignment)
    db.commit()
    db.refresh(assignment)

    return {
        "message": "Teacher assigned successfully",
        "assignment_id": assignment.assignment_id,
        "teacher_id": assignment.teacher_id,
        "subject_id": assignment.subject_id,
        "semester": assignment.semester,
        "session": assignment.session
    }


def get_all_teacher_assignments(db: Session):
    records = (
        db.query(TeacherAssignment, Teacher, User, Subject)
        .join(Teacher, TeacherAssignment.teacher_id == Teacher.teacher_id)
        .join(User, Teacher.user_id == User.user_id)
        .join(Subject, TeacherAssignment.subject_id == Subject.subject_id)
        .all()
    )

    return [
        {
            "assignment_id": assignment.assignment_id,
            "teacher_id": teacher.teacher_id,
            "teacher_name": user.full_name,
            "subject_id": subject.subject_id,
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "semester": assignment.semester,
            "session": assignment.session,
            "assignment_date": assignment.assignment_date,
            "status": assignment.status
        }
        for assignment, teacher, user, subject in records
    ]

def _get_assignment(db: Session, assignment_id: int):
    assignment = db.query(TeacherAssignment).filter(TeacherAssignment.assignment_id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Teacher assignment not found")
    return assignment


def activate_teacher_assignment(db: Session, assignment_id: int):
    assignment = _get_assignment(db, assignment_id)
    assignment.status = "Active"
    db.commit(); db.refresh(assignment)
    return {"message": "Teacher assignment activated successfully", "assignment_id": assignment_id, "status": assignment.status}


def deactivate_teacher_assignment(db: Session, assignment_id: int):
    assignment = _get_assignment(db, assignment_id)
    assignment.status = "Inactive"
    db.commit(); db.refresh(assignment)
    return {"message": "Teacher assignment deactivated successfully", "assignment_id": assignment_id, "status": assignment.status}


def delete_teacher_assignment_permanently(db: Session, assignment_id: int):
    assignment = _get_assignment(db, assignment_id)
    db.delete(assignment)
    db.commit()
    return {"message": "Teacher assignment deleted permanently", "assignment_id": assignment_id}
