"""
Sale Schemas
"""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class SaleBase(BaseModel):
    invoice_number: str
    product_id: int
    product_name: str
    customer_name: str = "Walk-in Customer"
    quantity: int
    unit_price: float
    total_amount: float
    payment_method: str = "cash"  # cash, transfer, card
    location_id: int
    stock_before: Optional[int] = None
    stock_after: Optional[int] = None
    notes: Optional[str] = None

class SaleCreate(SaleBase):
    pass

class SaleResponse(SaleBase):
    id: int
    sold_by: str
    sale_date: datetime
    
    class Config:
        from_attributes = True
