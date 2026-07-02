from pydantic import BaseModel
from datetime import date

from app.schemas.user_schema import UserCreate


class StudentCreate(BaseModel):
    user: UserCreate

    department: str
    current_semester: int
    admission_date: date