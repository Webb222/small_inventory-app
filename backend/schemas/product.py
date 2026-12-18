from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ProductBase(BaseModel):
    name: str
    sku: str
    category: str
    price: float
    quantity: int
    unit_type: str = 'pieces'  # 'cartons' or 'pieces'
    units_per_carton: int = 12  # How many pieces in one carton
    reorder_level: int = 5
    image: Optional[str] = None
    location_id: int

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    sku: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    quantity: Optional[int] = None
    unit_type: Optional[str] = None
    units_per_carton: Optional[int] = None
    reorder_level: Optional[int] = None
    image: Optional[str] = None

class Product(ProductBase):
    id: int
    unit_type: str
    units_per_carton: int
    added_by: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True
