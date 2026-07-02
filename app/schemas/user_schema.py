from pydantic import BaseModel, EmailStr
from datetime import date
from typing import Optional


class UserCreate(BaseModel):
    username: str
    password: Optional[str] = None
    full_name: str
    email: EmailStr
    phone: str
    address: str
    gender: str
    date_of_birth: date
    role: str
    status: str