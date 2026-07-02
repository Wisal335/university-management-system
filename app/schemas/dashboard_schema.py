from pydantic import BaseModel


class SemesterFilter(BaseModel):
    semester: int
    session: str