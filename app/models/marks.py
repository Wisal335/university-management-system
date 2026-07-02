from sqlalchemy import Column, Integer, String, Date, ForeignKey, Numeric
from app.database import Base


class Marks(Base):
    __tablename__ = "marks"

    marks_id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.student_id", ondelete="CASCADE"),
        nullable=False
    )

    subject_id = Column(
        Integer,
        ForeignKey("subjects.subject_id", ondelete="CASCADE"),
        nullable=False
    )

    teacher_id = Column(
        Integer,
        ForeignKey("teachers.teacher_id", ondelete="CASCADE"),
        nullable=False
    )

    semester = Column(Integer)

    session = Column(String(20))

    internal_obtained = Column(Numeric(5, 2))
    mid_obtained = Column(Numeric(5, 2))
    final_obtained = Column(Numeric(5, 2))

    total_obtained = Column(Numeric(5, 2))

    grade = Column(String(5))

    entry_date = Column(Date)
    last_updated = Column(Date)