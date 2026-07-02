import csv
import io
from datetime import datetime
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.student import Student
from app.models.teacher import Teacher
from app.models.subject import Subject
from app.models.department import Department
from app.models.enrollment import Enrollment
from app.models.teacher_assignment import TeacherAssignment


def _csv_response(filename: str, headers: list[str], rows: list[dict]):
    stream = io.StringIO()
    writer = csv.DictWriter(stream, fieldnames=headers, extrasaction="ignore")
    writer.writeheader()
    for row in rows:
        writer.writerow(row)
    stream.seek(0)
    return StreamingResponse(
        iter([stream.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


def export_students_csv(db: Session):
    records = db.query(Student, User).join(User, Student.user_id == User.user_id).all()
    headers = ["student_id", "user_id", "registration_number", "full_name", "email", "phone", "department", "current_semester", "admission_date", "status"]
    rows = [{
        "student_id": s.student_id, "user_id": u.user_id, "registration_number": s.registration_number,
        "full_name": u.full_name, "email": u.email, "phone": u.phone, "department": s.department,
        "current_semester": s.current_semester, "admission_date": s.admission_date, "status": u.status
    } for s, u in records]
    return _csv_response("students_export.csv", headers, rows)


def export_teachers_csv(db: Session):
    records = db.query(Teacher, User).join(User, Teacher.user_id == User.user_id).all()
    headers = ["teacher_id", "user_id", "full_name", "email", "phone", "department", "qualification", "joining_date", "status"]
    rows = [{
        "teacher_id": t.teacher_id, "user_id": u.user_id, "full_name": u.full_name, "email": u.email,
        "phone": u.phone, "department": t.department, "qualification": t.qualification,
        "joining_date": t.joining_date, "status": u.status
    } for t, u in records]
    return _csv_response("teachers_export.csv", headers, rows)


def export_subjects_csv(db: Session):
    subjects = db.query(Subject).all()
    headers = ["subject_id", "subject_code", "subject_name", "credit_hours", "semester", "internal_total", "mid_total", "final_total", "total_marks", "status"]
    rows = [{h: getattr(s, h) for h in headers} for s in subjects]
    return _csv_response("subjects_export.csv", headers, rows)


def export_departments_csv(db: Session):
    departments = db.query(Department).all()
    headers = ["department_id", "department_name", "department_code", "status"]
    rows = [{h: getattr(d, h) for h in headers} for d in departments]
    return _csv_response("departments_export.csv", headers, rows)


def export_enrollments_csv(db: Session):
    rows_q = db.query(Enrollment, Student, User, Subject).join(Student, Enrollment.student_id == Student.student_id).join(User, Student.user_id == User.user_id).join(Subject, Enrollment.subject_id == Subject.subject_id).all()
    headers = ["enrollment_id", "student_id", "student_name", "registration_number", "subject_id", "subject_code", "subject_name", "semester", "session", "enrollment_date", "status"]
    rows = [{
        "enrollment_id": e.enrollment_id, "student_id": s.student_id, "student_name": u.full_name,
        "registration_number": s.registration_number, "subject_id": sub.subject_id, "subject_code": sub.subject_code,
        "subject_name": sub.subject_name, "semester": e.semester, "session": e.session,
        "enrollment_date": e.enrollment_date, "status": e.status
    } for e, s, u, sub in rows_q]
    return _csv_response("enrollments_export.csv", headers, rows)


def export_teacher_assignments_csv(db: Session):
    rows_q = db.query(TeacherAssignment, Teacher, User, Subject).join(Teacher, TeacherAssignment.teacher_id == Teacher.teacher_id).join(User, Teacher.user_id == User.user_id).join(Subject, TeacherAssignment.subject_id == Subject.subject_id).all()
    headers = ["assignment_id", "teacher_id", "teacher_name", "subject_id", "subject_code", "subject_name", "semester", "session", "assignment_date", "status"]
    rows = [{
        "assignment_id": a.assignment_id, "teacher_id": t.teacher_id, "teacher_name": u.full_name,
        "subject_id": sub.subject_id, "subject_code": sub.subject_code, "subject_name": sub.subject_name,
        "semester": a.semester, "session": a.session, "assignment_date": a.assignment_date, "status": a.status
    } for a, t, u, sub in rows_q]
    return _csv_response("teacher_assignments_export.csv", headers, rows)
