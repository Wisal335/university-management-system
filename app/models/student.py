from sqlalchemy import Column, Integer, String, Date, ForeignKey
from app.database import Base


class Student(Base):
    __tablename__ = "students"

    student_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    registration_number = Column(
        String(50),
        unique=True,
        nullable=False
    )

    department = Column(String(100))

    current_semester = Column(Integer)

    admission_date = Column(Date)