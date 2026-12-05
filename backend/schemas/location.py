from pydantic import BaseModel
from typing import Optional

class LocationBase(BaseModel):
    name: str
    address: str
    phone: str
    manager: str

class LocationCreate(LocationBase):
    pass

class Location(LocationBase):
    id: int
    
    class Config:
        from_attributes = True
