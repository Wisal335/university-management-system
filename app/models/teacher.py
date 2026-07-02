from sqlalchemy import Column, Integer, String, Date, ForeignKey
from app.database import Base


class Teacher(Base):
    __tablename__ = "teachers"

    teacher_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    department = Column(String(100))

    qualification = Column(String(100))

    joining_date = Column(Date)