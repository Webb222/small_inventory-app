"""
Products Compatibility Layer
Maintains backward compatibility with old /products API
Routes to new master_products + inventory system
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional

from database import get_db
from auth import get_current_user, get_current_admin
from models.master_product import MasterProduct
from models.product_inventory import ProductInventory
from models.location import Location

router = APIRouter()

@router.get("/")
async def get_products_compat(
    location_id: Optional[int] = Query(None),
    category: Optional[str] = Query(None),
    low_stock: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Compatibility endpoint - mimics old /products API
    Returns products with inventory data
    """
    # Reuse inventory.py logic
    from routes.inventory import get_products_with_inventory
    return await get_products_with_inventory(location_id, category, low_stock, db, current_user)

@router.get("/{product_id}")
async def get_product_compat(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Compatibility endpoint - get single product"""
    from routes.inventory import get_product_inventory
    return await get_product_inventory(product_id, db, current_user)

@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_product_compat(
    product_data: dict,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Compatibility endpoint - create product
    Creates both master_product and inventory entry
    """
    # Workers can only create products at their location
    location_id = product_data.get('location_id')
    
    if current_user.get("role") == "worker":
        if location_id != current_user.get("location_id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only create products at your location"
            )
    
    # Check if master product with this SKU exists
    sku = product_data.get('sku')
    master_product = db.query(MasterProduct).filter(MasterProduct.sku == sku).first()
    
    if master_product:
        # Master product exists - just add inventory for this location
        # Check if already exists at this location
        existing_inventory = db.query(ProductInventory).filter(
            ProductInventory.master_product_id == master_product.id,
            ProductInventory.location_id == location_id
        ).first()
        
        if existing_inventory:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Product already exists at this location"
            )
        
        # Create inventory entry
        inventory = ProductInventory(
            master_product_id=master_product.id,
            location_id=location_id,
            quantity=product_data.get('quantity', 0),
            reorder_level=product_data.get('reorder_level', 5),
            added_by=current_user.get('username')
        )
        
        db.add(inventory)
        db.commit()
        db.refresh(inventory)
        
        return {
            "id": inventory.id,
            "message": "Product added to location inventory",
            "master_product_id": master_product.id
        }
    
    else:
        # Create new master product
        master_product = MasterProduct(
            name=product_data.get('name'),
            sku=sku,
            category=product_data.get('category'),
            oil_type=product_data.get('oil_type', 'Seal Oil'),
            brand=product_data.get('brand', 'Total'),
            price=product_data.get('price'),
            liters=product_data.get('liters', 0.0),
            unit_type=product_data.get('unit_type', 'bottle'),
            units_per_carton=product_data.get('units_per_carton', 12),
            image=product_data.get('image'),
            description=product_data.get('description')
        )
        
        db.add(master_product)
        db.flush()  # Get master_product.id
        
        # Create inventory entry
        inventory = ProductInventory(
            master_product_id=master_product.id,
            location_id=location_id,
            quantity=product_data.get('quantity', 0),
            reorder_level=product_data.get('reorder_level', 5),
            added_by=current_user.get('username')
        )
        
        db.add(inventory)
        db.commit()
        db.refresh(master_product)
        db.refresh(inventory)
        
        return {
            "id": inventory.id,
            "message": "Master product created and added to location",
            "master_product_id": master_product.id,
            "sku": sku
        }


@router.put("/{product_id}")
async def update_product_compat(
    product_id: int,
    product_data: dict,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """
    Compatibility endpoint - update product
    
    Smart routing:
    - Price/name/category/specs -> Updates master_product (affects all locations)
    - Quantity/reorder_level -> Updates inventory (location-specific)
    """
    # Get inventory record
    inventory = db.query(ProductInventory).filter(
        ProductInventory.id == product_id
    ).first()
    
    if not inventory:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    master_product_id = inventory.master_product_id
    
    # Separate master fields from inventory fields
    master_fields = {}
    inventory_fields = {}
    
    for key, value in product_data.items():
        if key in ['name', 'category', 'price', 'liters', 'unit_type', 'units_per_carton', 'image']:
            master_fields[key] = value
        elif key in ['quantity', 'min_stock_level']:
            if key == 'min_stock_level':
                inventory_fields['reorder_level'] = value
            else:
                inventory_fields[key] = value
    
    # Update master product if needed
    if master_fields:
        master_product = db.query(MasterProduct).filter(
            MasterProduct.id == master_product_id
        ).first()
        
        for field, value in master_fields.items():
            setattr(master_product, field, value)
        
        if 'price' in master_fields:
            print(f"💰 Updated price of '{master_product.name}' to ₦{master_fields['price']} (affects ALL locations)")
    
    # Update inventory if needed
    if inventory_fields:
        for field, value in inventory_fields.items():
            setattr(inventory, field, value)
    
    db.commit()
    
    return {"message": "Product updated successfully"}

@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_product_compat(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    """Compatibility endpoint - delete product from location"""
    from routes.inventory import remove_product_from_location
    return await remove_product_from_location(product_id, db, current_user)
