from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    first_name: str = Field(min_length=1, max_length=50)
    last_name: str = Field(min_length=1, max_length=50)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    phone: str | None = Field(default=None, max_length=20)


class UserResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    phone: str | None
    role: str
    created_at: datetime
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class UserUpdate(BaseModel):
    first_name: str = Field(default=None, min_length=1, max_length=50)
    last_name: str = Field(default=None, min_length=1, max_length=50)
    email: EmailStr = None
    phone: str | None = Field(default=None, max_length=20)


class UserRoleUpdate(BaseModel):
    role: Literal["customer", "staff", "admin"]
