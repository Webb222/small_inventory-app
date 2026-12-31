"""
Master Product Model - Universal product definition
One master product can exist in multiple locations with different inventory levels
"""
from sqlalchemy import Column, Integer, String, Numeric, Text, DateTime, CheckConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class MasterProduct(Base):
    """
    Master Product - The universal product definition
    Contains: name, SKU, category, price, specifications (liters, unit type)
    
    When admin edits price/specs here, it affects ALL locations
    """
    __tablename__ = "master_products"
    
    # Primary Key
    id = Column(Integer, primary_key=True, index=True)
    
    # Product Identity
    name = Column(String(255), nullable=False, index=True)
    sku = Column(String(100), unique=True, nullable=False, index=True)
    oil_type = Column(String(50), default='Seal Oil')  # Seal Oil or Drum Oil
    brand = Column(String(100), default='Total')  # Total, Castrol, Shell, Mobil, etc.
    category = Column(String(100), nullable=False, index=True)
    
    # Pricing & Specifications
    price = Column(Numeric(10, 2), nullable=False, default=0)
    liters = Column(Numeric(10, 2), default=0)
    unit_type = Column(String(50), default='bottle')  # seal, drum, bottle, can, piece
    units_per_carton = Column(Integer, default=12)
    
    # Media & Description
    image = Column(Text, nullable=True)
    description = Column(Text, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    inventory = relationship("ProductInventory", back_populates="master_product", cascade="all, delete-orphan")
    
    # Constraints
    __table_args__ = (
        CheckConstraint(
            "unit_type IN ('seal', 'drum', 'bottle', 'can', 'piece')",
            name='check_unit_type'
        ),
    )
    
    def __repr__(self):
        return f"<MasterProduct(id={self.id}, name='{self.name}', sku='{self.sku}', price={self.price})>"
