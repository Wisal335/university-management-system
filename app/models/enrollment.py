from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Date
from sqlalchemy import ForeignKey

from app.database import Base


class Enrollment(Base):
    __tablename__ = "enrollment"

    enrollment_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    student_id = Column(
        Integer,
        ForeignKey(
            "students.student_id",
            ondelete="CASCADE"
        ),
        nullable=False
    )

    subject_id = Column(
        Integer,
        ForeignKey(
            "subjects.subject_id",
            ondelete="CASCADE"
        ),
        nullable=False
    )

    semester = Column(Integer)

    session = Column(String(20))

    enrollment_date = Column(Date)

    status = Column(String(20))