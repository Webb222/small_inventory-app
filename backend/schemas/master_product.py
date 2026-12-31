"""
Master Product Schemas - Request/Response models
"""
from pydantic import BaseModel, Field, validator
from typing import Optional
from datetime import datetime
from decimal import Decimal

class MasterProductBase(BaseModel):
    """Base schema with common fields"""
    name: str = Field(..., min_length=1, max_length=255, description="Product name")
    sku: str = Field(..., min_length=1, max_length=100, description="Unique SKU code")
    category: str = Field(..., min_length=1, max_length=100, description="Product category")
    price: Decimal = Field(..., ge=0, description="Product price")
    liters: Optional[Decimal] = Field(0, ge=0, description="Volume in liters")
    unit_type: str = Field('bottle', description="Unit type: seal, drum, bottle, can, piece")
    units_per_carton: int = Field(12, ge=1, description="Units per carton")
    image: Optional[str] = Field(None, description="Product image (base64 or URL)")
    description: Optional[str] = Field(None, description="Product description")
    
    @validator('unit_type')
    def validate_unit_type(cls, v):
        allowed = ['seal', 'drum', 'bottle', 'can', 'piece']
        if v not in allowed:
            raise ValueError(f"unit_type must be one of {allowed}")
        return v

class MasterProductCreate(MasterProductBase):
    """Schema for creating a new master product"""
    pass

class MasterProductUpdate(BaseModel):
    """Schema for updating a master product - all fields optional"""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    category: Optional[str] = Field(None, min_length=1, max_length=100)
    price: Optional[Decimal] = Field(None, ge=0)
    liters: Optional[Decimal] = Field(None, ge=0)
    unit_type: Optional[str] = None
    units_per_carton: Optional[int] = Field(None, ge=1)
    image: Optional[str] = None
    description: Optional[str] = None
    
    @validator('unit_type')
    def validate_unit_type(cls, v):
        if v is not None:
            allowed = ['seal', 'drum', 'bottle', 'can', 'piece']
            if v not in allowed:
                raise ValueError(f"unit_type must be one of {allowed}")
        return v

class MasterProductResponse(MasterProductBase):
    """Schema for master product response"""
    id: int
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True
