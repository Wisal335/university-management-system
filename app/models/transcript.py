from sqlalchemy import Column, Integer, String, Date, ForeignKey, Numeric, Boolean
from app.database import Base


class Transcript(Base):
    __tablename__ = "transcript"

    transcript_id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.student_id", ondelete="CASCADE"),
        nullable=False
    )

    semester = Column(Integer)

    session = Column(String(20))

    gpa = Column(Numeric(3, 2))
    cgpa = Column(Numeric(3, 2))

    total_credit_hours = Column(Integer)
    earned_credit_hours = Column(Integer)

    result_date = Column(Date)

    # ── NEW FIELDS ──────────────────────────────────────────────────────────────
    is_approved = Column(Boolean, default=False, nullable=False)
    approved_by = Column(Integer, ForeignKey("users.user_id", ondelete="SET NULL"), nullable=True)
    approved_at = Column(Date, nullable=True)
    # ────────────────────────────────────────────────────────────────────────────