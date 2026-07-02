from sqlalchemy.orm import Session
from sqlalchemy import func, case

from app.models.student import Student
from app.models.teacher import Teacher
from app.models.subject import Subject
from app.models.enrollment import Enrollment
from app.models.marks import Marks
from app.models.transcript import Transcript
from app.models.user import User


def get_dashboard_summary(db: Session):

    return {
        "total_students": db.query(Student).count(),
        "total_teachers": db.query(Teacher).count(),
        "total_subjects": db.query(Subject).count(),
        "total_enrollments": db.query(Enrollment).count(),
        "total_marks_records": db.query(Marks).count(),
        "total_transcripts": db.query(Transcript).count()
    }


def get_top_students(db: Session):

    results = (
        db.query(
            Transcript.student_id,
            func.max(Transcript.cgpa).label("cgpa")
        )
        .group_by(
            Transcript.student_id
        )
        .order_by(
            func.max(Transcript.cgpa).desc()
        )
        .limit(10)
        .all()
    )

    response = []

    for row in results:

        student = (
            db.query(Student)
            .filter(
                Student.student_id == row.student_id
            )
            .first()
        )

        user = (
            db.query(User)
            .filter(
                User.user_id == student.user_id
            )
            .first()
        )

        response.append(
            {
                "student_id": student.student_id,
                "full_name": user.full_name,
                "registration_number": student.registration_number,
                "cgpa": float(row.cgpa)
            }
        )

    return response


def get_subject_performance(db: Session):

    results = (
        db.query(
            Subject.subject_code,
            Subject.subject_name,
            func.avg(
                Marks.total_obtained
            ).label("average_marks")
        )
        .join(
            Marks,
            Subject.subject_id == Marks.subject_id
        )
        .group_by(
            Subject.subject_code,
            Subject.subject_name
        )
        .all()
    )

    return [
        {
            "subject_code": row.subject_code,
            "subject_name": row.subject_name,
            "average_marks": round(
                float(row.average_marks),
                2
            )
        }
        for row in results
    ]


def get_semester_summary(
    db: Session,
    semester: int,
    session: str
):

    transcripts = (
        db.query(Transcript)
        .filter(
            Transcript.semester == semester,
            Transcript.session == session
        )
        .all()
    )

    if not transcripts:
        return {
            "message": "No transcript found"
        }

    total_students = len(transcripts)

    average_gpa = round(
        sum(
            float(t.gpa)
            for t in transcripts
        ) / total_students,
        2
    )

    average_cgpa = round(
        sum(
            float(t.cgpa)
            for t in transcripts
        ) / total_students,
        2
    )

    return {
        "semester": semester,
        "session": session,
        "students": total_students,
        "average_gpa": average_gpa,
        "average_cgpa": average_cgpa
    }

def get_advanced_analytics(db: Session):
    active_students = db.query(Student).join(User, Student.user_id == User.user_id).filter(User.status == "Active").count()
    inactive_students = db.query(Student).join(User, Student.user_id == User.user_id).filter(User.status != "Active").count()
    active_teachers = db.query(Teacher).join(User, Teacher.user_id == User.user_id).filter(User.status == "Active").count()
    inactive_teachers = db.query(Teacher).join(User, Teacher.user_id == User.user_id).filter(User.status != "Active").count()

    students_by_department = [
        {"department": row.department or "Unknown", "count": row.count}
        for row in db.query(Student.department, func.count(Student.student_id).label("count")).group_by(Student.department).all()
    ]
    teachers_by_department = [
        {"department": row.department or "Unknown", "count": row.count}
        for row in db.query(Teacher.department, func.count(Teacher.teacher_id).label("count")).group_by(Teacher.department).all()
    ]
    enrollments_by_semester = [
        {"semester": row.semester, "session": row.session, "count": row.count}
        for row in db.query(Enrollment.semester, Enrollment.session, func.count(Enrollment.enrollment_id).label("count")).group_by(Enrollment.semester, Enrollment.session).order_by(Enrollment.semester.asc()).all()
    ]
    pass_fail_by_subject = [
        {"subject_code": row.subject_code, "subject_name": row.subject_name, "passed": int(row.passed or 0), "failed": int(row.failed or 0)}
        for row in db.query(
            Subject.subject_code,
            Subject.subject_name,
            func.sum(case((Marks.grade != "F", 1), else_=0)).label("passed"),
            func.sum(case((Marks.grade == "F", 1), else_=0)).label("failed"),
        ).join(Marks, Subject.subject_id == Marks.subject_id).group_by(Subject.subject_code, Subject.subject_name).all()
    ]
    transcript_status = {
        "approved": db.query(Transcript).filter(Transcript.is_approved == True).count(),
        "pending": db.query(Transcript).filter(Transcript.is_approved == False).count(),
    }
    return {
        "users": {"active_students": active_students, "inactive_students": inactive_students, "active_teachers": active_teachers, "inactive_teachers": inactive_teachers},
        "students_by_department": students_by_department,
        "teachers_by_department": teachers_by_department,
        "enrollments_by_semester": enrollments_by_semester,
        "pass_fail_by_subject": pass_fail_by_subject,
        "transcript_status": transcript_status,
    }
