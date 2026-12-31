"""
Sale Schemas
"""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class SaleBase(BaseModel):
    invoice_number: str
    inventory_id: int  # References product_inventory (master_product + location)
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
    product_id: Optional[int] = None  # Legacy field for backward compatibility
    
    class Config:
        from_attributes = True
        # Explicitly include all fields
        json_schema_extra = {
            "example": {
                "id": 1,
                "invoice_number": "INV-123456",
                "inventory_id": 1,
                "product_name": "Total Engine Oil",
                "customer_name": "John Doe",
                "quantity": 5,
                "unit_price": 2500.00,
                "total_amount": 12500.00,
                "payment_method": "cash",
                "location_id": 1,
                "sold_by": "worker1",
                "stock_before": 100,
                "stock_after": 95,
                "notes": "Regular sale",
                "sale_date": "2026-12-22T10:30:00"
            }
        }
