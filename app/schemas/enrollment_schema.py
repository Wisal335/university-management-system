from pydantic import BaseModel
from datetime import date


class EnrollmentCreate(BaseModel):

    student_id: int

    subject_id: int

    semester: int

    session: str

    enrollment_date: date

    status: str