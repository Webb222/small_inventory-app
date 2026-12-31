"""
Product Inventory Model - Location-specific stock levels
Links master products to locations with quantity information
"""
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class ProductInventory(Base):
    """
    Product Inventory - Location-specific stock levels
    Links: master_product_id -> location_id with quantity
    
    Multiple locations can have the same master product with different quantities
    Example: "NNPC OIL" (master) exists at Location A (80 units) and Location B (115 units)
    """
    __tablename__ = "product_inventory"
    
    # Primary Key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign Keys
    master_product_id = Column(Integer, ForeignKey('master_products.id', ondelete='CASCADE'), nullable=False, index=True)
    location_id = Column(Integer, ForeignKey('locations.id', ondelete='CASCADE'), nullable=False, index=True)
    
    # Inventory Data (location-specific)
    quantity = Column(Integer, nullable=False, default=0)
    reorder_level = Column(Integer, default=5)  # Minimum stock alert threshold
    
    # Audit Fields
    added_by = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    master_product = relationship("MasterProduct", back_populates="inventory")
    location = relationship("Location")
    
    # Constraints - Each master product can only appear once per location
    __table_args__ = (
        UniqueConstraint('master_product_id', 'location_id', name='uix_product_location'),
    )
    
    def __repr__(self):
        return f"<ProductInventory(id={self.id}, master_product_id={self.master_product_id}, location_id={self.location_id}, quantity={self.quantity})>"
