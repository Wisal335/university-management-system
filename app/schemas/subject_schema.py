from pydantic import BaseModel


class SubjectCreate(BaseModel):

    subject_code: str
    subject_name: str

    credit_hours: int

    semester: int

    internal_total: int
    mid_total: int
    final_total: int

    total_marks: int

    description: str

    status: str