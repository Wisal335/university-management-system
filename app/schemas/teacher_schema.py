from pydantic import BaseModel
from datetime import date

from app.schemas.user_schema import UserCreate


class TeacherCreate(BaseModel):
    user: UserCreate

    department: str
    qualification: str
    joining_date: date