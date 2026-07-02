from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.academic_session import AcademicSession


def create_academic_session(db: Session, request):
    existing = (
        db.query(AcademicSession)
        .filter(AcademicSession.session_name == request.session_name)
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Academic session already exists"
        )

    session = AcademicSession(
        session_name=request.session_name,
        status=request.status
    )

    db.add(session)
    db.commit()
    db.refresh(session)

    return {
        "message": "Academic session created successfully",
        "session_id": session.session_id,
        "session_name": session.session_name,
        "status": session.status
    }


def get_all_academic_sessions(db: Session):
    sessions = (
        db.query(AcademicSession)
        .order_by(AcademicSession.session_id.asc())
        .all()
    )

    return [
        {
            "session_id": s.session_id,
            "session_name": s.session_name,
            "status": s.status,
            "label": s.session_name
        }
        for s in sessions
    ]


def get_active_academic_sessions(db: Session):
    sessions = (
        db.query(AcademicSession)
        .filter(AcademicSession.status == "Active")
        .order_by(AcademicSession.session_id.asc())
        .all()
    )

    return [
        {
            "session_id": s.session_id,
            "session_name": s.session_name,
            "status": s.status,
            "label": s.session_name
        }
        for s in sessions
    ]


def deactivate_academic_session(db: Session, session_id: int):
    session = (
        db.query(AcademicSession)
        .filter(AcademicSession.session_id == session_id)
        .first()
    )

    if not session:
        raise HTTPException(status_code=404, detail="Academic session not found")

    session.status = "Inactive"

    db.commit()
    db.refresh(session)

    return {
        "message": "Academic session deactivated successfully",
        "session_id": session.session_id,
        "status": session.status
    }

def activate_academic_session(db: Session, session_id: int):
    session = (
        db.query(AcademicSession)
        .filter(AcademicSession.session_id == session_id)
        .first()
    )

    if not session:
        raise HTTPException(status_code=404, detail="Academic session not found")

    session.status = "Active"

    db.commit()
    db.refresh(session)

    return {
        "message": "Academic session activated successfully",
        "session_id": session.session_id,
        "status": session.status
    }
from fastapi import HTTPException
from app.models.academic_session import AcademicSession


def delete_academic_session(db, session_id: int):
    session = (
        db.query(AcademicSession)
        .filter(AcademicSession.session_id == session_id)
        .first()
    )

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Academic session not found"
        )

    db.delete(session)
    db.commit()

    return {"message": "Academic session deleted successfully"}