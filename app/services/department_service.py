from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.department import Department


def create_department(db: Session, request):
    existing_name = (
        db.query(Department)
        .filter(Department.department_name == request.department_name)
        .first()
    )

    if existing_name:
        raise HTTPException(
            status_code=400,
            detail="Department name already exists"
        )

    existing_code = (
        db.query(Department)
        .filter(Department.department_code == request.department_code)
        .first()
    )

    if existing_code:
        raise HTTPException(
            status_code=400,
            detail="Department code already exists"
        )

    department = Department(
        department_name=request.department_name,
        department_code=request.department_code.upper(),
        status=request.status
    )

    db.add(department)
    db.commit()
    db.refresh(department)

    return {
        "message": "Department created successfully",
        "department_id": department.department_id,
        "department_name": department.department_name,
        "department_code": department.department_code,
        "status": department.status
    }


def get_all_departments(db: Session):
    departments = (
        db.query(Department)
        .order_by(Department.department_id.asc())
        .all()
    )

    return [
        {
            "department_id": d.department_id,
            "department_name": d.department_name,
            "department_code": d.department_code,
            "status": d.status,
            "label": f"{d.department_name} ({d.department_code})"
        }
        for d in departments
    ]


def get_active_departments(db: Session):
    departments = (
        db.query(Department)
        .filter(Department.status == "Active")
        .order_by(Department.department_name.asc())
        .all()
    )

    return [
        {
            "department_id": d.department_id,
            "department_name": d.department_name,
            "department_code": d.department_code,
            "status": d.status,
            "label": f"{d.department_name} ({d.department_code})"
        }
        for d in departments
    ]


def deactivate_department(db: Session, department_id: int):
    department = (
        db.query(Department)
        .filter(Department.department_id == department_id)
        .first()
    )

    if not department:
        raise HTTPException(status_code=404, detail="Department not found")

    department.status = "Inactive"

    db.commit()
    db.refresh(department)

    return {
        "message": "Department deactivated successfully",
        "department_id": department.department_id,
        "status": department.status
    }
def activate_department(db: Session, department_id: int):
    department = (
        db.query(Department)
        .filter(Department.department_id == department_id)
        .first()
    )

    if not department:
        raise HTTPException(status_code=404, detail="Department not found")

    department.status = "Active"

    db.commit()
    db.refresh(department)

    return {
        "message": "Department activated successfully",
        "department_id": department.department_id,
        "status": department.status
    }