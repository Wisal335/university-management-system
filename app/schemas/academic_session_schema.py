from pydantic import BaseModel


class AcademicSessionCreate(BaseModel):
    session_name: str
    status: str = "Active"