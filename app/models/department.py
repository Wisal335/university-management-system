from sqlalchemy import Column, Integer, String
from app.database import Base


class Department(Base):
    __tablename__ = "departments"

    department_id = Column(Integer, primary_key=True, index=True)
    department_name = Column(String(100), unique=True, nullable=False)
    department_code = Column(String(20), unique=True, nullable=False)
    status = Column(String(20), default="Active")