from pydantic import BaseModel
from datetime import date


class TeacherAssignmentCreate(BaseModel):
    teacher_id: int
    subject_id: int
    semester: int
    session: str
    assignment_date: date
    status: str