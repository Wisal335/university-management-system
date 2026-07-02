from sqlalchemy import Column, Integer, String, Date, ForeignKey
from app.database import Base


class TeacherAssignment(Base):
    __tablename__ = "teacher_assignment"

    assignment_id = Column(Integer, primary_key=True, index=True)

    teacher_id = Column(
        Integer,
        ForeignKey("teachers.teacher_id", ondelete="CASCADE"),
        nullable=False
    )

    subject_id = Column(
        Integer,
        ForeignKey("subjects.subject_id", ondelete="CASCADE"),
        nullable=False
    )

    semester = Column(Integer)

    session = Column(String(20))

    assignment_date = Column(Date)

    status = Column(String(20))