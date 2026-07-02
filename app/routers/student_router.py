from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.oauth2 import get_current_user
from app.models.user import User

from app.services.student_portal_service import (
    get_my_profile,
    get_my_subjects,
    get_my_current_subjects,
    get_my_marks,
    get_my_transcript
)


router = APIRouter(
    prefix="/student",
    tags=["Student"]
)


@router.get("/profile")
def my_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_my_profile(db, current_user)


@router.get("/subjects")
def my_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_my_subjects(db, current_user)


@router.get("/current-subjects")
def my_current_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_my_current_subjects(db, current_user)


@router.get("/marks")
def my_marks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_my_marks(db, current_user)


@router.get("/transcript")
def my_transcript(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_my_transcript(db, current_user)