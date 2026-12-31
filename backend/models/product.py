from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey, Text
from sqlalchemy.sql import func
from database import Base

class Product(Base):
    __tablename__ = "products"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    sku = Column(String(100), unique=True, nullable=False, index=True)
    oil_type = Column(String(50), nullable=True, default='Seal Oil')  # Seal Oil or Drum Oil
    brand = Column(String(100), nullable=True, default='Total')  # Total, Castrol, Shell, etc.
    category = Column(String(100), nullable=False)
    liters = Column(Numeric(5, 2), nullable=True, default=0.0)  # Volume in liters
    price = Column(Numeric(10, 2), nullable=False)
    quantity = Column(Integer, nullable=False, default=0)
    unit_type = Column(String(20), nullable=False, default='bottle')  # bottle, drum, can, piece
    units_per_carton = Column(Integer, nullable=False, default=12)  # How many pieces in one carton
    reorder_level = Column(Integer, nullable=False, default=5)
    image = Column(Text, nullable=True)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=False, index=True)
    added_by = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
