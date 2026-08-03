from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    """Payload for POST /auth/register."""
    email: EmailStr
    name: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=8)


class LoginRequest(BaseModel):
    """Payload for POST /auth/login."""
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    """Returned by register, login, and refresh endpoints."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    """Payload for POST /auth/refresh."""
    refresh_token: str


# Legacy alias – kept so any existing code that imported AuthRequest still works
class AuthRequest(BaseModel):
    email: EmailStr
    password: str
