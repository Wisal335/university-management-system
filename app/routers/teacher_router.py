from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.oauth2 import get_current_user
from app.models.user import User
from app.models.teacher import Teacher

from app.schemas.marks_schema import MarksCreate, MarksUpdate


from app.services.teacher_service import (
    get_assigned_subjects,
    get_subject_students,
    get_student_performance,
    get_all_assigned_students,
    get_performance_students_for_teacher
)

from app.services.marks_service import (
    create_marks,
    get_teacher_marks,
    update_marks,
    delete_marks
)

# ── NEW ───────────────────────────────────────────────────────────────────────
from app.services.csv_import_service import import_marks_from_csv
# ─────────────────────────────────────────────────────────────────────────────


router = APIRouter(
    prefix="/teacher",
    tags=["Teacher"]
)


# ── All existing endpoints (unchanged) ───────────────────────────────────────

@router.post("/marks")
def add_marks(
    request: MarksCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return create_marks(db, request, current_user)


@router.get("/assigned-subjects")
def assigned_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_assigned_subjects(db, current_user)


@router.get("/students/{subject_id}")
def subject_students(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_subject_students(db, current_user, subject_id)


@router.get("/student-performance/{student_id}")
def student_performance(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_student_performance(db, current_user, student_id)


# ── NEW: Teacher CSV marks import ─────────────────────────────────────────────

@router.post("/import/marks")
async def import_marks_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Teacher uploads a CSV to bulk-enter marks for their assigned subjects.
    Required columns: student_id, subject_id, semester, session,
                      internal_obtained, mid_obtained, final_obtained
    Optional columns: entry_date
    """
    if current_user.role != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can use this endpoint")

    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are allowed")

    teacher = db.query(Teacher).filter(Teacher.user_id == current_user.user_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher record not found")

    file_bytes = await file.read()
    return import_marks_from_csv(db, file_bytes, teacher_id=teacher.teacher_id)


@router.get("/students")
def all_assigned_students(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return get_all_assigned_students(db, current_user)


@router.get("/performance/students")
def performance_students(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return get_performance_students_for_teacher(db, current_user)


@router.get("/marks")
def view_teacher_marks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_teacher_marks(db, current_user)


@router.patch("/marks/{marks_id}")
def edit_marks(
    marks_id: int,
    request: MarksUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return update_marks(db, marks_id, request, current_user)


@router.delete("/marks/{marks_id}")
def remove_marks(
    marks_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return delete_marks(db, marks_id, current_user)