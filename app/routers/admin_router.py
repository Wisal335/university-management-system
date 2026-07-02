from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.oauth2 import get_current_user
from app.models.user import User

from app.schemas.student_schema import StudentCreate
from app.schemas.teacher_schema import TeacherCreate
from app.schemas.subject_schema import SubjectCreate
from app.schemas.admin_schema import AdminCreate
from app.schemas.bulk_action_schema import UserBulkAction

from app.services.student_service import create_student
from app.services.teacher_service import create_teacher
from app.services.subject_service import create_subject

from app.services.admin_management_service import (
    create_admin_user,
    get_all_users,
    deactivate_user,
    deactivate_student,
    deactivate_teacher,
    deactivate_subject,
    get_all_students,
    get_all_teachers,
    get_all_subjects,
    get_all_marks,
    activate_user,
    activate_student,
    activate_teacher,
    delete_user_permanently,
    delete_student_permanently,
    delete_teacher_permanently,
    delete_subject_permanently,
    bulk_delete_users,
    bulk_set_user_status
)

# ── NEW ───────────────────────────────────────────────────────────────────────
from app.services.csv_import_service import (
    import_students_from_csv,
    import_teachers_from_csv,
    import_marks_from_csv,
    import_subjects_from_csv,
    import_enrollments_from_csv,
    import_teacher_assignments_from_csv
)
# ─────────────────────────────────────────────────────────────────────────────


router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


def admin_only(current_user: User):
    if current_user.role.lower() != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admin can perform this action"
        )


# ── All existing endpoints (unchanged) ───────────────────────────────────────

@router.post("/admins")
def add_admin(request: AdminCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return create_admin_user(db, request)


@router.post("/students")
def add_student(request: StudentCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return create_student(db, request)


@router.post("/teachers")
def add_teacher(request: TeacherCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return create_teacher(db, request)


@router.post("/subjects")
def add_subject(request: SubjectCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return create_subject(db, request)


@router.get("/users")
def all_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return get_all_users(db)


@router.get("/students")
def view_students(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return get_all_students(db)


@router.get("/teachers")
def view_teachers(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return get_all_teachers(db)


@router.get("/subjects")
def view_subjects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return get_all_subjects(db)


@router.delete("/subjects/{subject_id}")
def delete_subject_record(subject_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return delete_subject_permanently(db, subject_id)


@router.get("/marks")
def view_marks(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return get_all_marks(db)


@router.patch("/users/{user_id}/deactivate")
def deactivate_any_user(user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    if current_user.user_id == user_id:
        raise HTTPException(status_code=400, detail="Admin cannot deactivate own account")
    return deactivate_user(db, user_id)


@router.patch("/students/{student_id}/deactivate")
def deactivate_student_account(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return deactivate_student(db, student_id)


@router.patch("/teachers/{teacher_id}/deactivate")
def deactivate_teacher_account(teacher_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return deactivate_teacher(db, teacher_id)


@router.patch("/subjects/{subject_id}/deactivate")
def deactivate_subject_record(subject_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return deactivate_subject(db, subject_id)


@router.patch("/users/{user_id}/activate")
def activate_any_user(user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return activate_user(db, user_id)


@router.delete("/users/{user_id}")
def delete_any_user(user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return delete_user_permanently(db, user_id, current_user)


# ── NEW: CSV Import endpoints ─────────────────────────────────────────────────

@router.post("/import/students")
async def import_students_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Bulk import students from a CSV file."""
    admin_only(current_user)
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are allowed")
    file_bytes = await file.read()
    return import_students_from_csv(db, file_bytes)


@router.post("/import/teachers")
async def import_teachers_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Bulk import teachers from a CSV file."""
    admin_only(current_user)
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are allowed")
    file_bytes = await file.read()
    return import_teachers_from_csv(db, file_bytes)


@router.post("/import/marks")
async def import_marks_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Bulk import marks from a CSV file (admin — no teacher assignment check)."""
    admin_only(current_user)
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are allowed")
    file_bytes = await file.read()
    return import_marks_from_csv(db, file_bytes, teacher_id=None)

# ── Professional admin actions: students / teachers / users ──────────────────

@router.patch("/students/{student_id}/activate")
def activate_student_account(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return activate_student(db, student_id)


@router.delete("/students/{student_id}")
def delete_student_record(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return delete_student_permanently(db, student_id)


@router.patch("/teachers/{teacher_id}/activate")
def activate_teacher_account(teacher_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return activate_teacher(db, teacher_id)


@router.delete("/teachers/{teacher_id}")
def delete_teacher_record(teacher_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return delete_teacher_permanently(db, teacher_id)


@router.post("/users/bulk-delete")
def bulk_delete_user_accounts(request: UserBulkAction, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return bulk_delete_users(db, request.user_ids, current_user)


@router.post("/users/bulk-activate")
def bulk_activate_user_accounts(request: UserBulkAction, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return bulk_set_user_status(db, request.user_ids, "Active", current_user)


@router.post("/users/bulk-deactivate")
def bulk_deactivate_user_accounts(request: UserBulkAction, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return bulk_set_user_status(db, request.user_ids, "Inactive", current_user)


# ── Extra CSV import endpoints ───────────────────────────────────────────────

@router.post("/import/subjects")
async def import_subjects_csv(file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are allowed")
    return import_subjects_from_csv(db, await file.read())


@router.post("/import/enrollments")
async def import_enrollments_csv(file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are allowed")
    return import_enrollments_from_csv(db, await file.read())


@router.post("/import/teacher-assignments")
async def import_teacher_assignments_csv(file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are allowed")
    return import_teacher_assignments_from_csv(db, await file.read())


# ── CSV export endpoints ─────────────────────────────────────────────────────

@router.get("/export/students")
def export_students(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    from app.services.export_service import export_students_csv
    return export_students_csv(db)


@router.get("/export/teachers")
def export_teachers(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    from app.services.export_service import export_teachers_csv
    return export_teachers_csv(db)


@router.get("/export/subjects")
def export_subjects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    from app.services.export_service import export_subjects_csv
    return export_subjects_csv(db)


@router.get("/export/departments")
def export_departments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    from app.services.export_service import export_departments_csv
    return export_departments_csv(db)


@router.get("/export/enrollments")
def export_enrollments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    from app.services.export_service import export_enrollments_csv
    return export_enrollments_csv(db)


@router.get("/export/teacher-assignments")
def export_teacher_assignments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    from app.services.export_service import export_teacher_assignments_csv
    return export_teacher_assignments_csv(db)
