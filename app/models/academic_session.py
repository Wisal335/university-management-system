from sqlalchemy import Column, Integer, String
from app.database import Base


class AcademicSession(Base):
    __tablename__ = "academic_sessions"

    session_id = Column(Integer, primary_key=True, index=True)
    session_name = Column(String(50), unique=True, nullable=False)
    status = Column(String(20), default="Active")