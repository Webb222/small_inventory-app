"""
Product Inventory Schemas - Request/Response models
"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from decimal import Decimal

class ProductInventoryBase(BaseModel):
    """Base schema for inventory"""
    master_product_id: int = Field(..., description="Master product ID")
    location_id: int = Field(..., description="Location ID")
    quantity: int = Field(..., ge=0, description="Stock quantity")
    reorder_level: int = Field(5, ge=0, description="Reorder threshold")

class ProductInventoryCreate(ProductInventoryBase):
    """Schema for creating inventory record"""
    pass

class ProductInventoryUpdate(BaseModel):
    """Schema for updating inventory - all fields optional"""
    quantity: Optional[int] = Field(None, ge=0)
    reorder_level: Optional[int] = Field(None, ge=0)

class ProductInventoryResponse(ProductInventoryBase):
    """Schema for inventory response"""
    id: int
    added_by: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

class ProductWithInventory(BaseModel):
    """
    Combined schema - Master product data + inventory data
    This is what the frontend receives
    """
    # Inventory fields
    id: int = Field(..., description="Inventory ID (for edit/delete operations)")
    master_product_id: int
    location_id: int
    quantity: int
    min_stock_level: int  # Frontend uses this name
    
    # Master product fields
    name: str
    sku: str
    oil_type: Optional[str] = None
    brand: Optional[str] = None
    category: str
    price: float
    liters: float
    unit_type: str
    units_per_carton: int
    image: Optional[str]
    
    # Additional info
    location_name: Optional[str] = None
    
    class Config:
        from_attributes = True
