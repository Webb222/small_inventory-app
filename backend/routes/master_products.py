"""
Master Products API Routes
Handles universal product definitions (not tied to locations)
Admin-only operations
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from auth import get_current_admin
from models.master_product import MasterProduct
from models.product_inventory import ProductInventory
from schemas.master_product import (
    MasterProductCreate,
    MasterProductUpdate,
    MasterProductResponse
)

router = APIRouter()

@router.get("/", response_model=List[MasterProductResponse])
async def get_all_master_products(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """
    Get all master products (admin only)
    Returns universal product definitions without location-specific data
    """
    products = db.query(MasterProduct).order_by(MasterProduct.name).all()
    return products

@router.get("/{master_product_id}", response_model=MasterProductResponse)
async def get_master_product(
    master_product_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """Get a single master product by ID"""
    product = db.query(MasterProduct).filter(
        MasterProduct.id == master_product_id
    ).first()
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Master product {master_product_id} not found"
        )
    
    return product

@router.post("/", response_model=MasterProductResponse, status_code=status.HTTP_201_CREATED)
async def create_master_product(
    product_data: MasterProductCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """
    Create a new master product (admin only)
    This creates the universal product definition
    Use POST /inventory to add it to specific locations
    """
    # Check if SKU already exists
    existing = db.query(MasterProduct).filter(
        MasterProduct.sku == product_data.sku
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Product with SKU '{product_data.sku}' already exists"
        )
    
    # Create master product
    new_product = MasterProduct(**product_data.dict())
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    
    return new_product

@router.put("/{master_product_id}", response_model=MasterProductResponse)
async def update_master_product(
    master_product_id: int,
    product_data: MasterProductUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """
    Update master product (admin only)
    
    IMPORTANT: Changes here affect ALL locations!
    - Price change: Updates price at all locations
    - Specs change: Updates specifications everywhere
    - Quantity: Use PUT /inventory/{inventory_id} instead (location-specific)
    """
    product = db.query(MasterProduct).filter(
        MasterProduct.id == master_product_id
    ).first()
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Master product {master_product_id} not found"
        )
    
    # Update only provided fields
    update_data = product_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)
    
    db.commit()
    db.refresh(product)
    
    # Log what was updated
    if 'price' in update_data:
        print(f"💰 Admin updated price of '{product.name}' to ₦{update_data['price']} (affects ALL locations)")
    
    return product

@router.delete("/{master_product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_master_product(
    master_product_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """
    Delete master product (admin only)
    
    WARNING: This removes the product from ALL locations!
    Cascade delete will remove all inventory records
    """
    product = db.query(MasterProduct).filter(
        MasterProduct.id == master_product_id
    ).first()
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Master product {master_product_id} not found"
        )
    
    # Check how many locations have this product
    inventory_count = db.query(ProductInventory).filter(
        ProductInventory.master_product_id == master_product_id
    ).count()
    
    print(f"⚠️  Deleting master product '{product.name}' from {inventory_count} location(s)")
    
    db.delete(product)
    db.commit()
    
    return None
