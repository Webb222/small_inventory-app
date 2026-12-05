from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class SaleBase(BaseModel):
    product_id: int
    customer_name: str
    quantity: int
    unit_price: float
    total_amount: float
    location_id: int
    notes: Optional[str] = None

class SaleCreate(SaleBase):
    pass

class Sale(SaleBase):
    id: int
    invoice_number: str
    product_name: str
    location_name: str
    stock_before: int
    stock_after: int
    sold_by: str
    created_at: datetime
    
    class Config:
        from_attributes = True
