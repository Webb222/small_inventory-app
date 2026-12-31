from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey, Text
from sqlalchemy.sql import func
from database import Base

class Sale(Base):
    __tablename__ = "sales"
    
    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(50), unique=True, nullable=False, index=True)
    
    # New: inventory_id references product_inventory (master_product + location)
    inventory_id = Column(Integer, ForeignKey("product_inventory.id", ondelete='RESTRICT'), nullable=True, index=True)
    
    # Legacy: product_id kept for backward compatibility (nullable)
    product_id = Column(Integer, nullable=True, index=True)
    
    product_name = Column(String(255), nullable=False)
    customer_name = Column(String(255), nullable=False, default='Walk-in Customer')
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Numeric(10, 2), nullable=False)
    total_amount = Column(Numeric(10, 2), nullable=False)
    payment_method = Column(String(20), nullable=False, default='cash')  # cash, transfer, card
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=False, index=True)
    sold_by = Column(String(255), nullable=False)
    stock_before = Column(Integer, nullable=True)  # Stock quantity before sale
    stock_after = Column(Integer, nullable=True)   # Stock quantity after sale
    notes = Column(Text, nullable=True)
    sale_date = Column(DateTime(timezone=True), server_default=func.now(), index=True)

