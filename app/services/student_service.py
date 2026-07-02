from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.student import Student
from app.models.department import Department

from app.auth.hashing import hash_password
from app.utils.password_generator import generate_temporary_password
from app.utils.email_sender import send_credentials_email


def generate_registration_number(db: Session, department: str, admission_year: int):
    dept = (
        db.query(Department)
        .filter(
            Department.department_name == department,
            Department.status == "Active"
        )
        .first()
    )

    if not dept:
        raise HTTPException(
            status_code=400,
            detail="Invalid department selected"
        )

    prefix = f"{dept.department_code}-{admission_year}"

    latest_student = (
        db.query(Student)
        .filter(Student.registration_number.like(f"{prefix}-%"))
        .order_by(Student.student_id.desc())
        .first()
    )

    if latest_student:
        try:
            last_number = int(latest_student.registration_number.split("-")[-1])
        except Exception:
            last_number = 0
    else:
        last_number = 0

    new_number = last_number + 1
    return f"{prefix}-{new_number:03d}"


def create_student(db: Session, request):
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

    if request.current_semester < 1 or request.current_semester > 8:
        raise HTTPException(
            status_code=400,
            detail="Current semester must be between 1 and 8"
        )

    registration_number = generate_registration_number(
        db=db,
        department=request.department,
        admission_year=request.admission_date.year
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
        role="Student",
        status=request.user.status
    )

    db.add(new_user)
    db.flush()

    student = Student(
        user_id=new_user.user_id,
        registration_number=registration_number,
        department=request.department,
        current_semester=request.current_semester,
        admission_date=request.admission_date
    )

    db.add(student)
    db.commit()
    db.refresh(student)

    email_sent = True
    try:
        send_credentials_email(
        receiver_email=new_user.email,
        full_name=new_user.full_name,
        username=new_user.username,
        password=temp_password,
        role="Student"
        )
    except Exception:
        email_sent = False

    return {
        "message": "Student created successfully." + (" Credentials sent by email." if email_sent else " Email not sent; check SMTP settings."),
        "student_id": student.student_id,
        "user_id": new_user.user_id,
        "username": new_user.username,
        "registration_number": student.registration_number
    }