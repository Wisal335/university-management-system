from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.oauth2 import get_current_user
from app.models.user import User

from app.schemas.account_schema import (
    ChangePasswordRequest,
    AdminResetPasswordRequest
)

from app.services.account_service import (
    change_password,
    admin_reset_password
)


router = APIRouter(
    prefix="/account",
    tags=["Account"]
)


@router.post("/change-password")
def change_my_password(
    request: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return change_password(db, current_user, request)


@router.post("/admin-reset-password")
def reset_user_password(
    request: AdminResetPasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return admin_reset_password(db, current_user, request)

@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user)
):
    return {
        "user_id": current_user.user_id,
        "username": current_user.username,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role,
        "status": current_user.status
    }