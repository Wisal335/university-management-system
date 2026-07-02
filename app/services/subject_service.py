from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.subject import Subject


def create_subject(db: Session, request):

    existing_subject = (
        db.query(Subject)
        .filter(
            Subject.subject_code == request.subject_code
        )
        .first()
    )

    if existing_subject:
        raise HTTPException(
            status_code=400,
            detail="Subject code already exists"
        )

    if request.credit_hours < 1 or request.credit_hours > 6:
        raise HTTPException(
            status_code=400,
            detail="Credit hours must be between 1 and 6"
        )

    if request.semester < 1 or request.semester > 8:
        raise HTTPException(
            status_code=400,
            detail="Semester must be between 1 and 8"
        )

    calculated_total = (
        request.internal_total +
        request.mid_total +
        request.final_total
    )

    if calculated_total != request.total_marks:
        raise HTTPException(
            status_code=400,
            detail=f"Internal + Mid + Final must equal Total Marks ({request.total_marks})"
        )

    subject = Subject(
        subject_code=request.subject_code,
        subject_name=request.subject_name,
        credit_hours=request.credit_hours,
        semester=request.semester,
        internal_total=request.internal_total,
        mid_total=request.mid_total,
        final_total=request.final_total,
        total_marks=request.total_marks,
        description=request.description,
        status=request.status
    )

    db.add(subject)
    db.commit()
    db.refresh(subject)

    return {
        "message": "Subject created successfully",
        "subject_id": subject.subject_id,
        "subject_code": subject.subject_code
    }