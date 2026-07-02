from pydantic import BaseModel, EmailStr
from datetime import date


class AdminCreate(BaseModel):
    username: str
    password: str
    full_name: str
    email: EmailStr
    phone: str
    address: str
    gender: str
    date_of_birth: date
    status: str