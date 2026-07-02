from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Date
from sqlalchemy import DateTime
from sqlalchemy.sql import func

from app.database import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)

    username = Column(String(100), unique=True, nullable=False)

    password = Column(String(255), nullable=False)

    full_name = Column(String(150), nullable=False)

    email = Column(String(150), unique=True)

    phone = Column(String(20))

    address = Column(String)

    gender = Column(String(20))

    date_of_birth = Column(Date)

    role = Column(String(20), nullable=False)

    status = Column(String(20))

    created_at = Column(
        DateTime,
        server_default=func.now()
    )