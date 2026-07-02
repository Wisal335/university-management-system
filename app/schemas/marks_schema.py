from pydantic import BaseModel
from datetime import date


class MarksCreate(BaseModel):
    student_id: int
    subject_id: int
    semester: int
    session: str
    internal_obtained: float
    mid_obtained: float
    final_obtained: float
    entry_date: date


class MarksUpdate(BaseModel):
    internal_obtained: float
    mid_obtained: float
    final_obtained: float
    entry_date: date | None = None