"""
Product Inventory API Routes
Handles location-specific stock levels
Combines master product data with inventory data for the frontend
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, or_
from typing import List, Optional

from database import get_db
from auth import get_current_user, get_current_admin
from models.master_product import MasterProduct
from models.product_inventory import ProductInventory
from models.location import Location
from schemas.product_inventory import (
    ProductInventoryCreate,
    ProductInventoryUpdate,
    ProductWithInventory
)

router = APIRouter()

@router.get("/", response_model=List[ProductWithInventory])
async def get_products_with_inventory(
    location_id: Optional[int] = Query(None, description="Filter by location"),
    category: Optional[str] = Query(None, description="Filter by category"),
    low_stock: Optional[bool] = Query(None, description="Filter low stock items"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get products with inventory data
    
    Returns combined view of master products + inventory
    - Workers: See only their location
    - Admins: See all or filter by location
    """
    query = db.query(
        ProductInventory,
        MasterProduct,
        Location
    ).join(
        MasterProduct, ProductInventory.master_product_id == MasterProduct.id
    ).join(
        Location, ProductInventory.location_id == Location.id
    )
    
    # Role-based filtering
    if current_user.get("role") == "worker":
        # Workers see only their location (or depot for requesting stock)
        worker_location_id = current_user.get("location_id")
        
        if location_id:
            # Check if requesting depot or own location
            depot = db.query(Location).filter(Location.is_depot == True).first()
            
            if depot and location_id == depot.id:
                query = query.filter(ProductInventory.location_id == location_id)
            elif location_id == worker_location_id:
                query = query.filter(ProductInventory.location_id == worker_location_id)
            else:
                # Not authorized - restrict to own location
                query = query.filter(ProductInventory.location_id == worker_location_id)
        else:
            # No filter - show own location only
            query = query.filter(ProductInventory.location_id == worker_location_id)
    
    elif location_id:
        # Admin with location filter
        query = query.filter(ProductInventory.location_id == location_id)
    
    # Category filter
    if category:
        query = query.filter(MasterProduct.category == category)
    
    # Low stock filter
    if low_stock:
        query = query.filter(ProductInventory.quantity <= ProductInventory.reorder_level)
    
    # Execute query
    results = query.order_by(MasterProduct.name, Location.name).all()
    
    # Build response
    products = []
    for inventory, master, location in results:
        products.append({
            "id": inventory.id,
            "master_product_id": master.id,
            "location_id": inventory.location_id,
            "quantity": inventory.quantity,
            "min_stock_level": inventory.reorder_level,
            "name": master.name,
            "sku": master.sku,
            "oil_type": master.oil_type,
            "brand": master.brand,
            "category": master.category,
            "price": float(master.price),
            "liters": float(master.liters or 0),
            "unit_type": master.unit_type,
            "units_per_carton": master.units_per_carton,
            "image": master.image,
            "location_name": location.name
        })
    
    return products

@router.get("/{inventory_id}", response_model=ProductWithInventory)
async def get_product_inventory(
    inventory_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get a single product inventory record by ID"""
    result = db.query(
        ProductInventory,
        MasterProduct,
        Location
    ).join(
        MasterProduct, ProductInventory.master_product_id == MasterProduct.id
    ).join(
        Location, ProductInventory.location_id == Location.id
    ).filter(
        ProductInventory.id == inventory_id
    ).first()
    
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product inventory {inventory_id} not found"
        )
    
    inventory, master, location = result
    
    # Workers can only see their location
    if current_user.get("role") == "worker" and inventory.location_id != current_user.get("location_id"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view this product"
        )
    
    return {
        "id": inventory.id,
        "master_product_id": master.id,
        "location_id": inventory.location_id,
        "quantity": inventory.quantity,
        "min_stock_level": inventory.reorder_level,
        "name": master.name,
        "sku": master.sku,
        "oil_type": master.oil_type,
        "brand": master.brand,
        "category": master.category,
        "price": float(master.price),
        "liters": float(master.liters or 0),
        "unit_type": master.unit_type,
        "units_per_carton": master.units_per_carton,
        "image": master.image,
        "location_name": location.name
    }

@router.post("/", status_code=status.HTTP_201_CREATED)
async def add_product_to_location(
    inventory_data: ProductInventoryCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """
    Add an existing master product to a location (admin only)
    Creates inventory record linking master_product -> location
    """
    # Verify master product exists
    master_product = db.query(MasterProduct).filter(
        MasterProduct.id == inventory_data.master_product_id
    ).first()
    
    if not master_product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Master product {inventory_data.master_product_id} not found"
        )
    
    # Verify location exists
    location = db.query(Location).filter(
        Location.id == inventory_data.location_id
    ).first()
    
    if not location:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Location {inventory_data.location_id} not found"
        )
    
    # Check if already exists at this location
    existing = db.query(ProductInventory).filter(
        and_(
            ProductInventory.master_product_id == inventory_data.master_product_id,
            ProductInventory.location_id == inventory_data.location_id
        )
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Product '{master_product.name}' already exists at location '{location.name}'"
        )
    
    # Create inventory record
    new_inventory = ProductInventory(
        master_product_id=inventory_data.master_product_id,
        location_id=inventory_data.location_id,
        quantity=inventory_data.quantity,
        reorder_level=inventory_data.reorder_level,
        added_by=current_user.get("username")
    )
    
    db.add(new_inventory)
    db.commit()
    db.refresh(new_inventory)
    
    return {
        "message": f"Added '{master_product.name}' to location '{location.name}'",
        "inventory_id": new_inventory.id
    }

@router.put("/{inventory_id}")
async def update_product_inventory(
    inventory_id: int,
    inventory_data: ProductInventoryUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """
    Update inventory at a specific location (admin only)
    
    Updates quantity and reorder_level only
    For price/specs changes, use PUT /master-products/{id}
    """
    inventory = db.query(ProductInventory).filter(
        ProductInventory.id == inventory_id
    ).first()
    
    if not inventory:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product inventory {inventory_id} not found"
        )
    
    # Update only provided fields
    update_data = inventory_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(inventory, field, value)
    
    db.commit()
    db.refresh(inventory)
    
    return {
        "message": "Inventory updated successfully",
        "inventory_id": inventory.id
    }

@router.delete("/{inventory_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_product_from_location(
    inventory_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """
    Remove product from a location (admin only)
    
    Deletes the inventory record
    Master product remains for other locations
    """
    inventory = db.query(ProductInventory).filter(
        ProductInventory.id == inventory_id
    ).first()
    
    if not inventory:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product inventory {inventory_id} not found"
        )
    
    db.delete(inventory)
    db.commit()
    
    return None
