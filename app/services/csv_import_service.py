"""
csv_import_service.py
Handles bulk CSV import for Students, Teachers, and Marks.
Each function reads the uploaded CSV, validates every row,
and returns a detailed result report (success + errors per row).
"""

import csv
import io
from datetime import date, datetime
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.student import Student
from app.models.teacher import Teacher
from app.models.department import Department
from app.models.marks import Marks
from app.models.subject import Subject
from app.models.enrollment import Enrollment
from app.models.teacher_assignment import TeacherAssignment
from app.models.transcript import Transcript

from app.auth.hashing import hash_password
from app.utils.password_generator import generate_temporary_password
from app.utils.email_sender import send_credentials_email
from app.utils.helper import calculate_grade


# ─────────────────────────────────────────────────────────────────────────────
# PRIVATE HELPERS
# ─────────────────────────────────────────────────────────────────────────────

def _parse_csv(file_bytes: bytes) -> list[dict]:
    """Decode uploaded bytes and parse as CSV — handles Excel BOM."""
    try:
        text = file_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = file_bytes.decode("latin-1")

    reader = csv.DictReader(io.StringIO(text))
    rows = [row for row in reader]

    if not rows:
        raise HTTPException(status_code=400, detail="CSV file is empty or has no data rows")

    return rows


def _parse_date(value: str, field: str) -> date:
    """Try common date formats and return a date object."""
    value = value.strip()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%m/%d/%Y"):
        try:
            return datetime.strptime(value, fmt).date()
        except ValueError:
            continue
    raise ValueError(f"{field} has invalid date '{value}'. Use YYYY-MM-DD format.")


def _generate_registration_number(db: Session, department: str, admission_year: int) -> str:
    dept = (
        db.query(Department)
        .filter(Department.department_name == department, Department.status == "Active")
        .first()
    )
    if not dept:
        raise ValueError(f"Department '{department}' not found or inactive")

    prefix = f"{dept.department_code}-{admission_year}"
    latest = (
        db.query(Student)
        .filter(Student.registration_number.like(f"{prefix}-%"))
        .order_by(Student.student_id.desc())
        .first()
    )

    last_number = 0
    if latest:
        try:
            last_number = int(latest.registration_number.split("-")[-1])
        except Exception:
            pass

    return f"{prefix}-{last_number + 1:03d}"


# ─────────────────────────────────────────────────────────────────────────────
# IMPORT STUDENTS
# ─────────────────────────────────────────────────────────────────────────────
# Required CSV columns:
#   full_name, email, username, phone, address, gender,
#   date_of_birth, department, current_semester, admission_date
# Optional: password, status  (defaults to Active)

STUDENT_REQUIRED = [
    "full_name", "email", "username", "phone", "address",
    "gender", "date_of_birth", "department", "current_semester", "admission_date"
]


def import_students_from_csv(db: Session, file_bytes: bytes) -> dict:
    rows = _parse_csv(file_bytes)

    missing = [h for h in STUDENT_REQUIRED if h not in rows[0]]
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"CSV missing required columns: {', '.join(missing)}"
        )

    results = []
    success_count = 0
    error_count = 0

    for i, row in enumerate(rows, start=2):   # start=2: row 1 is header
        row_result = {"row": i, "name": row.get("full_name", "").strip()}

        try:
            full_name     = row["full_name"].strip()
            email         = row["email"].strip().lower()
            username      = row["username"].strip()
            phone         = row["phone"].strip()
            address       = row["address"].strip()
            gender        = row["gender"].strip()
            department    = row["department"].strip()
            status        = row.get("status", "Active").strip() or "Active"

            if not full_name: raise ValueError("full_name is required")
            if not email:     raise ValueError("email is required")
            if not username:  raise ValueError("username is required")

            date_of_birth  = _parse_date(row["date_of_birth"], "date_of_birth")
            admission_date = _parse_date(row["admission_date"], "admission_date")

            current_semester = int(row["current_semester"].strip())
            if current_semester < 1 or current_semester > 8:
                raise ValueError("current_semester must be between 1 and 8")

            if db.query(User).filter(User.username == username).first():
                raise ValueError(f"Username '{username}' already exists")

            if db.query(User).filter(User.email == email).first():
                raise ValueError(f"Email '{email}' already exists")

            dept = (
                db.query(Department)
                .filter(Department.department_name == department, Department.status == "Active")
                .first()
            )
            if not dept:
                raise ValueError(f"Department '{department}' not found or inactive")

            temp_password = row.get("password", "").strip() or generate_temporary_password()

            new_user = User(
                username=username,
                password=hash_password(temp_password),
                full_name=full_name,
                email=email,
                phone=phone,
                address=address,
                gender=gender,
                date_of_birth=date_of_birth,
                role="Student",
                status=status
            )
            db.add(new_user)
            db.flush()

            reg_number = _generate_registration_number(db, department, admission_date.year)

            new_student = Student(
                user_id=new_user.user_id,
                registration_number=reg_number,
                department=department,
                current_semester=current_semester,
                admission_date=admission_date
            )
            db.add(new_student)
            db.flush()

            # Email failure must NOT cancel the import
            try:
                send_credentials_email(
                    receiver_email=email,
                    full_name=full_name,
                    username=username,
                    password=temp_password,
                    role="Student"
                )
            except Exception:
                pass

            db.commit()

            row_result["status"]              = "success"
            row_result["student_id"]          = new_student.student_id
            row_result["registration_number"] = reg_number
            success_count += 1

        except Exception as e:
            db.rollback()
            row_result["status"] = "error"
            row_result["error"]  = str(e)
            error_count += 1

        results.append(row_result)

    return {
        "message": f"Import complete: {success_count} added, {error_count} failed",
        "total_rows": len(rows),
        "success_count": success_count,
        "error_count": error_count,
        "results": results
    }


# ─────────────────────────────────────────────────────────────────────────────
# IMPORT TEACHERS
# ─────────────────────────────────────────────────────────────────────────────
# Required CSV columns:
#   full_name, email, username, phone, address, gender,
#   date_of_birth, department, qualification, joining_date
# Optional: password, status

TEACHER_REQUIRED = [
    "full_name", "email", "username", "phone", "address",
    "gender", "date_of_birth", "department", "qualification", "joining_date"
]


def import_teachers_from_csv(db: Session, file_bytes: bytes) -> dict:
    rows = _parse_csv(file_bytes)

    missing = [h for h in TEACHER_REQUIRED if h not in rows[0]]
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"CSV missing required columns: {', '.join(missing)}"
        )

    results = []
    success_count = 0
    error_count = 0

    for i, row in enumerate(rows, start=2):
        row_result = {"row": i, "name": row.get("full_name", "").strip()}

        try:
            full_name     = row["full_name"].strip()
            email         = row["email"].strip().lower()
            username      = row["username"].strip()
            phone         = row["phone"].strip()
            address       = row["address"].strip()
            gender        = row["gender"].strip()
            department    = row["department"].strip()
            qualification = row["qualification"].strip()
            status        = row.get("status", "Active").strip() or "Active"

            if not full_name:     raise ValueError("full_name is required")
            if not email:         raise ValueError("email is required")
            if not username:      raise ValueError("username is required")
            if not qualification: raise ValueError("qualification is required")

            date_of_birth = _parse_date(row["date_of_birth"], "date_of_birth")
            joining_date  = _parse_date(row["joining_date"],  "joining_date")

            if db.query(User).filter(User.username == username).first():
                raise ValueError(f"Username '{username}' already exists")

            if db.query(User).filter(User.email == email).first():
                raise ValueError(f"Email '{email}' already exists")

            dept = (
                db.query(Department)
                .filter(Department.department_name == department, Department.status == "Active")
                .first()
            )
            if not dept:
                raise ValueError(f"Department '{department}' not found or inactive")

            temp_password = row.get("password", "").strip() or generate_temporary_password()

            new_user = User(
                username=username,
                password=hash_password(temp_password),
                full_name=full_name,
                email=email,
                phone=phone,
                address=address,
                gender=gender,
                date_of_birth=date_of_birth,
                role="Teacher",
                status=status
            )
            db.add(new_user)
            db.flush()

            new_teacher = Teacher(
                user_id=new_user.user_id,
                department=department,
                qualification=qualification,
                joining_date=joining_date
            )
            db.add(new_teacher)
            db.flush()

            try:
                send_credentials_email(
                    receiver_email=email,
                    full_name=full_name,
                    username=username,
                    password=temp_password,
                    role="Teacher"
                )
            except Exception:
                pass

            db.commit()

            row_result["status"]     = "success"
            row_result["teacher_id"] = new_teacher.teacher_id
            success_count += 1

        except Exception as e:
            db.rollback()
            row_result["status"] = "error"
            row_result["error"]  = str(e)
            error_count += 1

        results.append(row_result)

    return {
        "message": f"Import complete: {success_count} added, {error_count} failed",
        "total_rows": len(rows),
        "success_count": success_count,
        "error_count": error_count,
        "results": results
    }


# ─────────────────────────────────────────────────────────────────────────────
# IMPORT MARKS
# ─────────────────────────────────────────────────────────────────────────────
# Required CSV columns:
#   student_id, subject_id, semester, session,
#   internal_obtained, mid_obtained, final_obtained
# Optional: entry_date  (defaults to today)
#
# teacher_id = None → admin upload (no assignment check)
# teacher_id = int  → teacher upload (validates assignment)

MARKS_REQUIRED = [
    "student_id", "subject_id", "semester", "session",
    "internal_obtained", "mid_obtained", "final_obtained"
]


def import_marks_from_csv(db: Session, file_bytes: bytes, teacher_id: int = None) -> dict:
    rows = _parse_csv(file_bytes)

    missing = [h for h in MARKS_REQUIRED if h not in rows[0]]
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"CSV missing required columns: {', '.join(missing)}"
        )

    results = []
    success_count = 0
    error_count = 0

    for i, row in enumerate(rows, start=2):
        row_result = {
            "row": i,
            "student_id": row.get("student_id", "").strip(),
            "subject_id": row.get("subject_id", "").strip()
        }

        try:
            student_id = int(row["student_id"].strip())
            subject_id = int(row["subject_id"].strip())
            semester   = int(row["semester"].strip())
            session    = row["session"].strip()
            internal   = float(row["internal_obtained"].strip())
            mid        = float(row["mid_obtained"].strip())
            final      = float(row["final_obtained"].strip())
            entry_date = date.today()

            if "entry_date" in row and row["entry_date"].strip():
                entry_date = _parse_date(row["entry_date"], "entry_date")

            if semester < 1 or semester > 8:
                raise ValueError("semester must be between 1 and 8")
            if internal < 0 or mid < 0 or final < 0:
                raise ValueError("marks cannot be negative")

            # Validate subject
            subject = db.query(Subject).filter(Subject.subject_id == subject_id).first()
            if not subject:
                raise ValueError(f"Subject ID {subject_id} not found")
            if subject.status != "Active":
                raise ValueError(f"Subject '{subject.subject_name}' is inactive")

            # Marks range validation
            if subject.internal_total and internal > subject.internal_total:
                raise ValueError(f"Internal {internal} exceeds max {subject.internal_total}")
            if subject.mid_total and mid > subject.mid_total:
                raise ValueError(f"Mid {mid} exceeds max {subject.mid_total}")
            if subject.final_total and final > subject.final_total:
                raise ValueError(f"Final {final} exceeds max {subject.final_total}")

            # Validate student
            if not db.query(Student).filter(Student.student_id == student_id).first():
                raise ValueError(f"Student ID {student_id} not found")

            # Block marks if transcript already approved (marks are locked)
            approved = (
                db.query(Transcript)
                .filter(
                    Transcript.student_id == student_id,
                    Transcript.semester == semester,
                    Transcript.session == session,
                    Transcript.is_approved == True
                )
                .first()
            )
            if approved:
                raise ValueError(
                    f"Transcript already approved for student {student_id} "
                    f"sem {semester}. Marks are locked."
                )

            # Teacher assignment check. For admin upload, auto-pick the active assigned teacher
            # because marks.teacher_id is required by the database model.
            if teacher_id:
                assignment = (
                    db.query(TeacherAssignment)
                    .filter(
                        TeacherAssignment.teacher_id == teacher_id,
                        TeacherAssignment.subject_id == subject_id,
                        TeacherAssignment.semester == semester,
                        TeacherAssignment.session == session,
                        TeacherAssignment.status == "Active"
                    )
                    .first()
                )
                if not assignment:
                    raise ValueError(
                        f"Not assigned to subject {subject_id} "
                        f"for semester {semester} / {session}"
                    )
                marks_teacher_id = teacher_id
            else:
                assignment = (
                    db.query(TeacherAssignment)
                    .filter(
                        TeacherAssignment.subject_id == subject_id,
                        TeacherAssignment.semester == semester,
                        TeacherAssignment.session == session,
                        TeacherAssignment.status == "Active"
                    )
                    .first()
                )
                if not assignment:
                    raise ValueError(
                        f"No active teacher assignment found for subject {subject_id} "
                        f"semester {semester} / {session}"
                    )
                marks_teacher_id = assignment.teacher_id

            # Enrollment check
            enrollment = (
                db.query(Enrollment)
                .filter(
                    Enrollment.student_id == student_id,
                    Enrollment.subject_id == subject_id,
                    Enrollment.semester == semester,
                    Enrollment.session == session,
                    Enrollment.status == "Active"
                )
                .first()
            )
            if not enrollment:
                raise ValueError(
                    f"Student {student_id} not enrolled in subject {subject_id} "
                    f"for semester {semester}"
                )

            # Duplicate marks check
            existing = (
                db.query(Marks)
                .filter(
                    Marks.student_id == student_id,
                    Marks.subject_id == subject_id,
                    Marks.semester == semester,
                    Marks.session == session
                )
                .first()
            )
            if existing:
                raise ValueError(
                    f"Marks already exist for student {student_id} subject {subject_id}"
                )

            total = internal + mid + final
            grade = calculate_grade(total)

            db.add(Marks(
                student_id=student_id,
                subject_id=subject_id,
                teacher_id=marks_teacher_id,
                semester=semester,
                session=session,
                internal_obtained=internal,
                mid_obtained=mid,
                final_obtained=final,
                total_obtained=total,
                grade=grade,
                entry_date=entry_date,
                last_updated=date.today()
            ))
            db.commit()

            row_result["status"] = "success"
            row_result["total"]  = total
            row_result["grade"]  = grade
            success_count += 1

        except Exception as e:
            db.rollback()
            row_result["status"] = "error"
            row_result["error"]  = str(e)
            error_count += 1

        results.append(row_result)

    return {
        "message": f"Import complete: {success_count} added, {error_count} failed",
        "total_rows": len(rows),
        "success_count": success_count,
        "error_count": error_count,
        "results": results
    }
# ─────────────────────────────────────────────────────────────────────────────
# IMPORT SUBJECTS
# Required: subject_code, subject_name, credit_hours, semester, internal_total, mid_total, final_total, total_marks
# Optional: description, status
# ─────────────────────────────────────────────────────────────────────────────
SUBJECT_REQUIRED = ["subject_code", "subject_name", "credit_hours", "semester", "internal_total", "mid_total", "final_total", "total_marks"]


def import_subjects_from_csv(db: Session, file_bytes: bytes) -> dict:
    rows = _parse_csv(file_bytes)
    missing = [h for h in SUBJECT_REQUIRED if h not in rows[0]]
    if missing:
        raise HTTPException(status_code=400, detail=f"CSV missing required columns: {', '.join(missing)}")
    results, success_count, error_count = [], 0, 0
    for i, row in enumerate(rows, start=2):
        row_result = {"row": i, "subject_code": row.get("subject_code", "").strip()}
        try:
            code = row["subject_code"].strip().upper()
            name = row["subject_name"].strip()
            credit_hours = int(row["credit_hours"].strip())
            semester = int(row["semester"].strip())
            internal_total = int(row["internal_total"].strip())
            mid_total = int(row["mid_total"].strip())
            final_total = int(row["final_total"].strip())
            total_marks = int(row["total_marks"].strip())
            status = row.get("status", "Active").strip() or "Active"
            description = row.get("description", "").strip()
            if credit_hours < 1 or credit_hours > 6: raise ValueError("credit_hours must be between 1 and 6")
            if semester < 1 or semester > 8: raise ValueError("semester must be between 1 and 8")
            if internal_total + mid_total + final_total != total_marks:
                raise ValueError("internal_total + mid_total + final_total must equal total_marks")
            if db.query(Subject).filter(Subject.subject_code == code).first():
                raise ValueError(f"Subject code '{code}' already exists")
            subject = Subject(subject_code=code, subject_name=name, credit_hours=credit_hours, semester=semester,
                              internal_total=internal_total, mid_total=mid_total, final_total=final_total,
                              total_marks=total_marks, description=description, status=status)
            db.add(subject); db.commit(); db.refresh(subject)
            row_result.update({"status": "success", "subject_id": subject.subject_id})
            success_count += 1
        except Exception as e:
            db.rollback(); row_result.update({"status": "error", "error": str(e)}); error_count += 1
        results.append(row_result)
    return {"message": f"Import complete: {success_count} added, {error_count} failed", "total_rows": len(rows), "success_count": success_count, "error_count": error_count, "results": results}


ENROLLMENT_REQUIRED = ["student_id", "subject_id", "semester", "session", "enrollment_date"]


def import_enrollments_from_csv(db: Session, file_bytes: bytes) -> dict:
    rows = _parse_csv(file_bytes)
    missing = [h for h in ENROLLMENT_REQUIRED if h not in rows[0]]
    if missing:
        raise HTTPException(status_code=400, detail=f"CSV missing required columns: {', '.join(missing)}")
    results, success_count, error_count = [], 0, 0
    for i, row in enumerate(rows, start=2):
        row_result = {"row": i, "student_id": row.get("student_id", ""), "subject_id": row.get("subject_id", "")}
        try:
            student_id = int(row["student_id"].strip()); subject_id = int(row["subject_id"].strip())
            semester = int(row["semester"].strip()); session = row["session"].strip()
            enrollment_date = _parse_date(row["enrollment_date"], "enrollment_date")
            status = row.get("status", "Active").strip() or "Active"
            student = db.query(Student).filter(Student.student_id == student_id).first()
            if not student: raise ValueError(f"Student ID {student_id} not found")
            user = db.query(User).filter(User.user_id == student.user_id).first()
            if user.status != "Active": raise ValueError("Cannot enroll inactive student")
            subject = db.query(Subject).filter(Subject.subject_id == subject_id).first()
            if not subject: raise ValueError(f"Subject ID {subject_id} not found")
            if subject.status != "Active": raise ValueError("Cannot enroll in inactive subject")
            if semester != subject.semester: raise ValueError(f"This subject belongs to semester {subject.semester}")
            existing = db.query(Enrollment).filter(Enrollment.student_id == student_id, Enrollment.subject_id == subject_id, Enrollment.semester == semester, Enrollment.session == session).first()
            if existing: raise ValueError("Enrollment already exists")
            enrollment = Enrollment(student_id=student_id, subject_id=subject_id, semester=semester, session=session, enrollment_date=enrollment_date, status=status)
            db.add(enrollment); db.commit(); db.refresh(enrollment)
            row_result.update({"status": "success", "enrollment_id": enrollment.enrollment_id})
            success_count += 1
        except Exception as e:
            db.rollback(); row_result.update({"status": "error", "error": str(e)}); error_count += 1
        results.append(row_result)
    return {"message": f"Import complete: {success_count} added, {error_count} failed", "total_rows": len(rows), "success_count": success_count, "error_count": error_count, "results": results}


TEACHER_ASSIGNMENT_REQUIRED = ["teacher_id", "subject_id", "semester", "session", "assignment_date"]


def import_teacher_assignments_from_csv(db: Session, file_bytes: bytes) -> dict:
    rows = _parse_csv(file_bytes)
    missing = [h for h in TEACHER_ASSIGNMENT_REQUIRED if h not in rows[0]]
    if missing:
        raise HTTPException(status_code=400, detail=f"CSV missing required columns: {', '.join(missing)}")
    results, success_count, error_count = [], 0, 0
    for i, row in enumerate(rows, start=2):
        row_result = {"row": i, "teacher_id": row.get("teacher_id", ""), "subject_id": row.get("subject_id", "")}
        try:
            teacher_id = int(row["teacher_id"].strip()); subject_id = int(row["subject_id"].strip())
            semester = int(row["semester"].strip()); session = row["session"].strip()
            assignment_date = _parse_date(row["assignment_date"], "assignment_date")
            status = row.get("status", "Active").strip() or "Active"
            teacher = db.query(Teacher).filter(Teacher.teacher_id == teacher_id).first()
            if not teacher: raise ValueError(f"Teacher ID {teacher_id} not found")
            user = db.query(User).filter(User.user_id == teacher.user_id).first()
            if user.status != "Active": raise ValueError("Cannot assign inactive teacher")
            subject = db.query(Subject).filter(Subject.subject_id == subject_id).first()
            if not subject: raise ValueError(f"Subject ID {subject_id} not found")
            if subject.status != "Active": raise ValueError("Cannot assign inactive subject")
            if semester != subject.semester: raise ValueError(f"This subject belongs to semester {subject.semester}")
            existing = db.query(TeacherAssignment).filter(TeacherAssignment.subject_id == subject_id, TeacherAssignment.semester == semester, TeacherAssignment.session == session, TeacherAssignment.status == "Active").first()
            if existing: raise ValueError("Active assignment already exists for this subject/semester/session")
            assignment = TeacherAssignment(teacher_id=teacher_id, subject_id=subject_id, semester=semester, session=session, assignment_date=assignment_date, status=status)
            db.add(assignment); db.commit(); db.refresh(assignment)
            row_result.update({"status": "success", "assignment_id": assignment.assignment_id})
            success_count += 1
        except Exception as e:
            db.rollback(); row_result.update({"status": "error", "error": str(e)}); error_count += 1
        results.append(row_result)
    return {"message": f"Import complete: {success_count} added, {error_count} failed", "total_rows": len(rows), "success_count": success_count, "error_count": error_count, "results": results}
