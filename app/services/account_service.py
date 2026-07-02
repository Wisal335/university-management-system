from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.user import User
from app.auth.hashing import hash_password, verify_password
from app.utils.password_generator import generate_temporary_password
from app.utils.email_sender import send_credentials_email


def change_password(db: Session, current_user: User, request):
    user = db.query(User).filter(User.user_id == current_user.user_id).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if not verify_password(request.old_password, user.password):
        raise HTTPException(
            status_code=400,
            detail="Old password is incorrect"
        )

    user.password = hash_password(request.new_password)

    db.commit()

    return {
        "message": "Password changed successfully"
    }


def admin_reset_password(db: Session, current_user: User, request):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admin can reset password"
        )

    user = db.query(User).filter(User.user_id == request.user_id).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    temp_password = generate_temporary_password()

    user.password = hash_password(temp_password)

    db.commit()

    send_credentials_email(
        receiver_email=user.email,
        full_name=user.full_name,
        username=user.username,
        password=temp_password,
        role=user.role
    )

    return {
        "message": "Password reset successfully. New password sent by email.",
        "user_id": user.user_id,
        "username": user.username
    }