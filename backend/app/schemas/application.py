from typing import Optional
from datetime import datetime
from pydantic import BaseModel
from app.schemas.contest import ContestResponse


class ApplicationCreate(BaseModel):
    memo: Optional[str] = ""


class ApplicationResponse(BaseModel):
    id: str
    user_id: str
    contest_id: str
    status: str = "applied"
    memo: Optional[str] = ""
    applied_at: Optional[datetime] = None
    contest: Optional[ContestResponse] = None

    class Config:
        from_attributes = True
