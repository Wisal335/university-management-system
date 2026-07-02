from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.oauth2 import get_current_user
from app.models.user import User

from app.schemas.department_schema import DepartmentCreate
from app.schemas.academic_session_schema import AcademicSessionCreate

from app.services.department_service import (
    create_department,
    get_all_departments,
    get_active_departments,
    deactivate_department,
    activate_department
)

from app.services.academic_session_service import (
    create_academic_session,
    get_all_academic_sessions,
    get_active_academic_sessions,
    deactivate_academic_session,
    activate_academic_session,
    delete_academic_session,
)

router = APIRouter(
    prefix="/setup",
    tags=["Setup"]
)


def admin_only(current_user: User):
    if current_user.role.lower() != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admin can perform this action"
        )


@router.post("/departments")
def add_department(
    request: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return create_department(db, request)


@router.get("/departments")
def view_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return get_all_departments(db)


@router.get("/departments/active")
def view_active_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return get_active_departments(db)


@router.patch("/departments/{department_id}/deactivate")
def deactivate_department_record(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return deactivate_department(db, department_id)


@router.post("/sessions")
def add_academic_session(
    request: AcademicSessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return create_academic_session(db, request)


@router.get("/sessions")
def view_academic_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return get_all_academic_sessions(db)


@router.get("/sessions/active")
def view_active_academic_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return get_active_academic_sessions(db)


@router.patch("/sessions/{session_id}/deactivate")
def deactivate_session_record(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return deactivate_academic_session(db, session_id)

@router.patch("/departments/{department_id}/activate")
def activate_department_record(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return activate_department(db, department_id)


@router.patch("/sessions/{session_id}/activate")
def activate_session_record(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin_only(current_user)
    return activate_academic_session(db, session_id)

@router.delete("/sessions/{session_id}")
def delete_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    admin_only(current_user)
    return delete_academic_session(db, session_id)