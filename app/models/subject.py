from sqlalchemy import Column, Integer, String, Text
from app.database import Base


class Subject(Base):
    __tablename__ = "subjects"

    subject_id = Column(Integer, primary_key=True, index=True)

    subject_code = Column(
        String(20),
        unique=True,
        nullable=False
    )

    subject_name = Column(
        String(100),
        nullable=False
    )

    credit_hours = Column(Integer)

    semester = Column(Integer)

    internal_total = Column(Integer)

    mid_total = Column(Integer)

    final_total = Column(Integer)

    total_marks = Column(Integer)

    description = Column(Text)

    status = Column(String(20))