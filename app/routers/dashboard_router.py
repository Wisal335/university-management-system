from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.database import get_db

from app.auth.oauth2 import get_current_user
from app.models.user import User

from app.services.dashboard_service import (
    get_dashboard_summary,
    get_top_students,
    get_subject_performance,
    get_semester_summary,
    get_advanced_analytics
)


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


def admin_only(current_user):

    if current_user.role.lower() != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admin can access dashboard"
        )


@router.get("/summary")
def dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    admin_only(current_user)

    return get_dashboard_summary(db)


@router.get("/top-students")
def top_students(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    admin_only(current_user)

    return get_top_students(db)


@router.get("/subject-performance")
def subject_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    admin_only(current_user)

    return get_subject_performance(db)


@router.get("/semester-summary")
def semester_summary(
    semester: int,
    session: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    admin_only(current_user)

    return get_semester_summary(
        db,
        semester,
        session
    )


@router.get("/advanced-analytics")
def advanced_analytics(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    admin_only(current_user)
    return get_advanced_analytics(db)
