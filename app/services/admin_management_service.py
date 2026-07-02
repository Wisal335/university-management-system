from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.student import Student
from app.models.teacher import Teacher
from app.models.subject import Subject
from app.models.marks import Marks
from app.models.enrollment import Enrollment
from app.models.teacher_assignment import TeacherAssignment
from app.models.transcript import Transcript

from app.auth.hashing import hash_password


def create_admin_user(db: Session, request):
    existing_username = (
        db.query(User)
        .filter(User.username == request.username)
        .first()
    )

    if existing_username:
        raise HTTPException(
            status_code=400,
            detail="Username already exists"
        )

    existing_email = (
        db.query(User)
        .filter(User.email == request.email)
        .first()
    )

    if existing_email:
        raise HTTPException(
            status_code=400,
            detail="Email already exists"
        )

    admin = User(
        username=request.username,
        password=hash_password(request.password),
        full_name=request.full_name,
        email=request.email,
        phone=request.phone,
        address=request.address,
        gender=request.gender,
        date_of_birth=request.date_of_birth,
        role="admin",
        status=request.status
    )

    db.add(admin)
    db.commit()
    db.refresh(admin)

    return {
        "message": "Admin created successfully",
        "user_id": admin.user_id,
        "username": admin.username,
        "role": admin.role,
        "status": admin.status
    }


def get_all_users(db: Session):
    users = db.query(User).all()

    return [
        {
            "user_id": user.user_id,
            "username": user.username,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "status": user.status
        }
        for user in users
    ]


def get_all_students(db: Session):
    records = (
        db.query(Student, User)
        .join(User, Student.user_id == User.user_id)
        .all()
    )

    return [
        {
            "student_id": student.student_id,
            "user_id": user.user_id,
            "full_name": user.full_name,
            "email": user.email,
            "registration_number": student.registration_number,
            "department": student.department,
            "current_semester": student.current_semester,
            "admission_date": student.admission_date,
            "status": user.status
        }
        for student, user in records
    ]


def get_all_teachers(db: Session):
    records = (
        db.query(Teacher, User)
        .join(User, Teacher.user_id == User.user_id)
        .all()
    )

    return [
        {
            "teacher_id": teacher.teacher_id,
            "user_id": user.user_id,
            "full_name": user.full_name,
            "email": user.email,
            "department": teacher.department,
            "qualification": teacher.qualification,
            "joining_date": teacher.joining_date,
            "status": user.status
        }
        for teacher, user in records
    ]


def get_all_subjects(db: Session):
    subjects = db.query(Subject).all()

    return [
        {
            "subject_id": subject.subject_id,
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "credit_hours": subject.credit_hours,
            "semester": subject.semester,
            "internal_total": subject.internal_total,
            "mid_total": subject.mid_total,
            "final_total": subject.final_total,
            "total_marks": subject.total_marks,
            "status": subject.status
        }
        for subject in subjects
    ]


def get_all_marks(db: Session):
    records = (
        db.query(Marks, Student, User, Subject)
        .join(Student, Marks.student_id == Student.student_id)
        .join(User, Student.user_id == User.user_id)
        .join(Subject, Marks.subject_id == Subject.subject_id)
        .all()
    )

    return [
        {
            "marks_id": marks.marks_id,
            "student_id": student.student_id,
            "student_name": user.full_name,
            "subject_id": subject.subject_id,
            "subject_name": subject.subject_name,
            "semester": marks.semester,
            "session": marks.session,
            "total_obtained": float(marks.total_obtained),
            "grade": marks.grade
        }
        for marks, student, user, subject in records
    ]


def deactivate_user(db: Session, user_id: int):
    user = (
        db.query(User)
        .filter(User.user_id == user_id)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    user.status = "Inactive"

    db.commit()
    db.refresh(user)

    return {
        "message": "User deactivated successfully",
        "user_id": user.user_id,
        "username": user.username,
        "status": user.status
    }


def activate_user(db: Session, user_id: int):
    user = (
        db.query(User)
        .filter(User.user_id == user_id)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    user.status = "Active"

    db.commit()
    db.refresh(user)

    return {
        "message": "User activated successfully",
        "user_id": user.user_id,
        "username": user.username,
        "status": user.status
    }


def deactivate_student(db: Session, student_id: int):
    student = (
        db.query(Student)
        .filter(Student.student_id == student_id)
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

    user.status = "Inactive"
    db.commit()

    return {
        "message": "Student deactivated successfully"
    }


def deactivate_teacher(db: Session, teacher_id: int):
    teacher = (
        db.query(Teacher)
        .filter(Teacher.teacher_id == teacher_id)
        .first()
    )

    if not teacher:
        raise HTTPException(
            status_code=404,
            detail="Teacher not found"
        )

    user = (
        db.query(User)
        .filter(User.user_id == teacher.user_id)
        .first()
    )

    user.status = "Inactive"
    db.commit()

    return {
        "message": "Teacher deactivated successfully"
    }


def deactivate_subject(db: Session, subject_id: int):
    subject = (
        db.query(Subject)
        .filter(Subject.subject_id == subject_id)
        .first()
    )

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found"
        )

    subject.status = "Inactive"

    db.commit()
    db.refresh(subject)

    return {
        "message": "Subject deactivated successfully",
        "subject_id": subject.subject_id,
        "status": subject.status
    }


def delete_user_permanently(
    db: Session,
    user_id: int,
    current_user: User
):
    if current_user.user_id == user_id:
        raise HTTPException(
            status_code=400,
            detail="Admin cannot delete own account"
        )

    user = (
        db.query(User)
        .filter(User.user_id == user_id)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    student = (
        db.query(Student)
        .filter(Student.user_id == user.user_id)
        .first()
    )

    teacher = (
        db.query(Teacher)
        .filter(Teacher.user_id == user.user_id)
        .first()
    )

    if student:
        db.query(Marks).filter(
            Marks.student_id == student.student_id
        ).delete()

        db.query(Transcript).filter(
            Transcript.student_id == student.student_id
        ).delete()

        db.query(Enrollment).filter(
            Enrollment.student_id == student.student_id
        ).delete()

        db.delete(student)

    if teacher:
        db.query(Marks).filter(
            Marks.teacher_id == teacher.teacher_id
        ).delete()

        db.query(TeacherAssignment).filter(
            TeacherAssignment.teacher_id == teacher.teacher_id
        ).delete()

        db.delete(teacher)

    db.delete(user)
    db.commit()

    return {
        "message": "User deleted permanently",
        "user_id": user_id
    }


def delete_subject_permanently(
    db: Session,
    subject_id: int
):
    subject = (
        db.query(Subject)
        .filter(Subject.subject_id == subject_id)
        .first()
    )

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found"
        )

    db.query(Marks).filter(
        Marks.subject_id == subject_id
    ).delete()

    db.query(Enrollment).filter(
        Enrollment.subject_id == subject_id
    ).delete()

    db.query(TeacherAssignment).filter(
        TeacherAssignment.subject_id == subject_id
    ).delete()

    db.delete(subject)
    db.commit()

    return {
        "message": "Subject deleted permanently",
        "subject_id": subject_id
    }

def activate_student(db: Session, student_id: int):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return activate_user(db, student.user_id)


def activate_teacher(db: Session, teacher_id: int):
    teacher = db.query(Teacher).filter(Teacher.teacher_id == teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return activate_user(db, teacher.user_id)


def delete_student_permanently(db: Session, student_id: int):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    user = db.query(User).filter(User.user_id == student.user_id).first()
    dummy_admin = User(user_id=-1)
    return delete_user_permanently(db, user.user_id, dummy_admin)


def delete_teacher_permanently(db: Session, teacher_id: int):
    teacher = db.query(Teacher).filter(Teacher.teacher_id == teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    user = db.query(User).filter(User.user_id == teacher.user_id).first()
    dummy_admin = User(user_id=-1)
    return delete_user_permanently(db, user.user_id, dummy_admin)


def bulk_delete_users(db: Session, user_ids: list[int], current_user: User):
    if current_user.user_id in user_ids:
        raise HTTPException(status_code=400, detail="Admin cannot delete own account")
    deleted = []
    errors = []
    for user_id in user_ids:
        try:
            delete_user_permanently(db, user_id, current_user)
            deleted.append(user_id)
        except HTTPException as e:
            db.rollback()
            errors.append({"user_id": user_id, "error": e.detail})
        except Exception as e:
            db.rollback()
            errors.append({"user_id": user_id, "error": str(e)})
    return {"message": "Bulk delete completed", "deleted_count": len(deleted), "error_count": len(errors), "deleted": deleted, "errors": errors}


def bulk_set_user_status(db: Session, user_ids: list[int], status: str, current_user: User):
    if status not in ["Active", "Inactive"]:
        raise HTTPException(status_code=400, detail="Status must be Active or Inactive")
    if status == "Inactive" and current_user.user_id in user_ids:
        raise HTTPException(status_code=400, detail="Admin cannot deactivate own account")
    updated = db.query(User).filter(User.user_id.in_(user_ids)).update({User.status: status}, synchronize_session=False)
    db.commit()
    return {"message": f"{updated} user(s) set to {status}", "updated_count": updated}
