from pydantic import BaseModel, EmailStr
from datetime import datetime

class UserOut(BaseModel):
    model_config = {"from_attributes": True}
    id: str
    email: EmailStr
    name: str
    created_at: datetime
