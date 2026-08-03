from pydantic import BaseModel, EmailStr, Field
from typing import Optional
import uuid


class UserBase(BaseModel):
    email: EmailStr
    name: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserResponse(UserBase):
    """Full user object returned to authenticated callers."""
    id: uuid.UUID
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

    model_config = {"from_attributes": True}


# Alias used in auth.py router — both names resolve to the same schema
UserOut = UserResponse


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    sub: Optional[str] = None   # stored as UUID string in JWT
    exp: Optional[int] = None
