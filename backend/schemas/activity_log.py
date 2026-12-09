"""
Activity Log Schemas
"""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class ActivityLogBase(BaseModel):
    user_id: int
    user_name: str
    user_role: Optional[str] = None  # Make optional for old records
    location_id: Optional[int] = None  # Make optional for old records
    location_name: Optional[str] = None
    action: str
    description: str

class ActivityLogCreate(ActivityLogBase):
    pass

class ActivityLogResponse(ActivityLogBase):
    id: int
    timestamp: datetime
    
    class Config:
        from_attributes = True
