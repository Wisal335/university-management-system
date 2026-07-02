from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.teacher import Teacher
from app.models.teacher_assignment import TeacherAssignment
from app.models.subject import Subject
from app.models.enrollment import Enrollment
from app.models.student import Student
from app.models.marks import Marks
from app.models.department import Department

from app.auth.hashing import hash_password
from app.utils.password_generator import generate_temporary_password
from app.utils.email_sender import send_credentials_email


def create_teacher(db: Session, request):
    department = (
        db.query(Department)
        .filter(
            Department.department_name == request.department,
            Department.status == "Active"
        )
        .first()
    )

    if not department:
        raise HTTPException(
            status_code=400,
            detail="Invalid department selected"
        )

    existing_username = (
        db.query(User)
        .filter(User.username == request.user.username)
        .first()
    )

    if existing_username:
        raise HTTPException(
            status_code=400,
            detail="Username already exists"
        )

    existing_email = (
        db.query(User)
        .filter(User.email == request.user.email)
        .first()
    )

    if existing_email:
        raise HTTPException(
            status_code=400,
            detail="Email already exists"
        )

    temp_password = request.user.password or generate_temporary_password()

    new_user = User(
        username=request.user.username,
        password=hash_password(temp_password),
        full_name=request.user.full_name,
        email=request.user.email,
        phone=request.user.phone,
        address=request.user.address,
        gender=request.user.gender,
        date_of_birth=request.user.date_of_birth,
        role="Teacher",
        status=request.user.status
    )

    db.add(new_user)
    db.flush()

    teacher = Teacher(
        user_id=new_user.user_id,
        department=request.department,
        qualification=request.qualification,
        joining_date=request.joining_date
    )

    db.add(teacher)
    db.commit()
    db.refresh(teacher)

    email_sent = True
    try:
        send_credentials_email(
        receiver_email=new_user.email,
        full_name=new_user.full_name,
        username=new_user.username,
        password=temp_password,
        role="Teacher"
        )
    except Exception:
        email_sent = False

    return {
        "message": "Teacher created successfully." + (" Credentials sent by email." if email_sent else " Email not sent; check SMTP settings."),
        "teacher_id": teacher.teacher_id,
        "user_id": new_user.user_id,
        "username": new_user.username
    }


def get_logged_in_teacher(db: Session, current_user):
    teacher = (
        db.query(Teacher)
        .filter(Teacher.user_id == current_user.user_id)
        .first()
    )

    if not teacher:
        raise HTTPException(
            status_code=403,
            detail="Only teachers can access this resource"
        )

    return teacher


def get_assigned_subjects(db: Session, current_user):
    teacher = get_logged_in_teacher(db, current_user)

    assignments = (
        db.query(TeacherAssignment, Subject)
        .join(Subject, TeacherAssignment.subject_id == Subject.subject_id)
        .filter(
            TeacherAssignment.teacher_id == teacher.teacher_id,
            TeacherAssignment.status == "Active"
        )
        .all()
    )

    return [
        {
            "assignment_id": assignment.assignment_id,
            "subject_id": subject.subject_id,
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "credit_hours": subject.credit_hours,
            "semester": assignment.semester,
            "session": assignment.session
        }
        for assignment, subject in assignments
    ]


def get_subject_students(db: Session, current_user, subject_id: int):
    teacher = get_logged_in_teacher(db, current_user)

    assignment = (
        db.query(TeacherAssignment)
        .filter(
            TeacherAssignment.teacher_id == teacher.teacher_id,
            TeacherAssignment.subject_id == subject_id,
            TeacherAssignment.status == "Active"
        )
        .first()
    )

    if not assignment:
        raise HTTPException(
            status_code=403,
            detail="You are not assigned to this subject"
        )

    students = (
        db.query(Enrollment, Student, User)
        .join(Student, Enrollment.student_id == Student.student_id)
        .join(User, Student.user_id == User.user_id)
        .filter(
            Enrollment.subject_id == subject_id,
            Enrollment.status == "Active"
        )
        .all()
    )

    return [
        {
            "student_id": student.student_id,
            "full_name": user.full_name,
            "registration_number": student.registration_number,
            "department": student.department,
            "semester": enrollment.semester,
            "session": enrollment.session
        }
        for enrollment, student, user in students
    ]


def get_student_performance(db: Session, current_user, student_id: int):
    get_logged_in_teacher(db, current_user)

    records = (
        db.query(Marks, Subject)
        .join(Subject, Marks.subject_id == Subject.subject_id)
        .filter(Marks.student_id == student_id)
        .all()
    )

    return [
        {
            "subject_code": subject.subject_code,
            "subject_name": subject.subject_name,
            "semester": marks.semester,
            "session": marks.session,
            "internal": float(marks.internal_obtained),
            "mid": float(marks.mid_obtained),
            "final": float(marks.final_obtained),
            "total": float(marks.total_obtained),
            "grade": marks.grade
        }
        for marks, subject in records
    ]

def get_all_assigned_students(db: Session, current_user):
    """Return every student enrolled in subjects assigned to this teacher, grouped-friendly rows."""
    teacher = get_logged_in_teacher(db, current_user)
    rows = (
        db.query(TeacherAssignment, Subject, Enrollment, Student, User)
        .join(Subject, TeacherAssignment.subject_id == Subject.subject_id)
        .join(Enrollment, (Enrollment.subject_id == TeacherAssignment.subject_id) & (Enrollment.semester == TeacherAssignment.semester) & (Enrollment.session == TeacherAssignment.session))
        .join(Student, Enrollment.student_id == Student.student_id)
        .join(User, Student.user_id == User.user_id)
        .filter(
            TeacherAssignment.teacher_id == teacher.teacher_id,
            TeacherAssignment.status == "Active",
            Enrollment.status == "Active",
            User.status == "Active"
        )
        .order_by(Subject.subject_code.asc(), User.full_name.asc())
        .all()
    )
    return [{
        "assignment_id": a.assignment_id,
        "subject_id": subject.subject_id,
        "subject_code": subject.subject_code,
        "subject_name": subject.subject_name,
        "semester": a.semester,
        "session": a.session,
        "student_id": student.student_id,
        "registration_number": student.registration_number,
        "full_name": user.full_name,
        "email": user.email,
        "department": student.department,
        "current_semester": student.current_semester
    } for a, subject, enrollment, student, user in rows]


def get_performance_students_for_teacher(db: Session, current_user):
    """Students list for the Teacher > Student Performance dropdown/box."""
    rows = get_all_assigned_students(db, current_user)
    seen = set()
    unique = []
    for row in rows:
        if row["student_id"] in seen:
            continue
        seen.add(row["student_id"])
        unique.append({
            "student_id": row["student_id"],
            "registration_number": row["registration_number"],
            "full_name": row["full_name"],
            "email": row["email"],
            "department": row["department"],
            "current_semester": row["current_semester"]
        })
    return unique
