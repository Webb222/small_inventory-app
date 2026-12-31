"""
Products API - New Master Products Structure
Handles master_products (product definitions) and product_inventory (location stock)
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import get_db
from auth import get_current_user, get_current_admin
from decimal import Decimal

router = APIRouter()

@router.get("/")
async def get_products(
    location_id: Optional[int] = Query(None, description="Filter by location"),
    category: Optional[str] = Query(None, description="Filter by category"),
    low_stock: Optional[bool] = Query(None, description="Filter low stock items"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get all products with inventory for specified location(s)
    Returns products joined with their inventory data
    """
    print(f"\n📦 FETCHING PRODUCTS (New Structure)")
    print(f"User: {current_user.get('username')} (Role: {current_user.get('role')})")
    
    # Build query - join master_products with product_inventory
    query_conditions = []
    params = {}
    
    # Location filter
    if location_id:
        query_conditions.append("pi.location_id = :location_id")
        params['location_id'] = location_id
    elif current_user.get("role") == "worker":
        # Workers see only their location
        query_conditions.append("pi.location_id = :location_id")
        params['location_id'] = current_user.get("location_id")
    
    # Category filter
    if category:
        query_conditions.append("mp.category = :category")
        params['category'] = category
    
    # Low stock filter
    if low_stock:
        query_conditions.append("pi.quantity <= pi.reorder_level")
    
    where_clause = "WHERE " + " AND ".join(query_conditions) if query_conditions else ""
    
    # Execute query
    result = db.execute(text(f"""
        SELECT 
            mp.id as master_product_id,
            mp.name,
            mp.sku,
            mp.category,
            mp.price,
            mp.liters,
            mp.unit_type,
            mp.units_per_carton,
            mp.image,
            pi.id as inventory_id,
            pi.quantity,
            pi.reorder_level as min_stock_level,
            pi.location_id,
            l.name as location_name
        FROM master_products mp
        LEFT JOIN product_inventory pi ON mp.id = pi.master_product_id
        LEFT JOIN locations l ON pi.location_id = l.id
        {where_clause}
        ORDER BY mp.name, l.name
    """), params)
    
    products = []
    for row in result:
        products.append({
            "id": row.inventory_id or row.master_product_id,  # Use inventory_id for edit/delete
            "master_product_id": row.master_product_id,
            "name": row.name,
            "sku": row.sku,
            "category": row.category,
            "price": float(row.price),
            "liters": float(row.liters or 0),
            "unit_type": row.unit_type,
            "units_per_carton": row.units_per_carton,
            "image": row.image,
            "quantity": row.quantity or 0,
            "min_stock_level": row.reorder_level or 5,
            "location_id": row.location_id,
            "location_name": row.location_name
        })
    
    print(f"✅ Returning {len(products)} products\n")
    return products

@router.get("/{product_id}")
async def get_product(
    product_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a single product by inventory ID"""
    result = db.execute(text("""
        SELECT 
            mp.id as master_product_id,
            mp.name,
            mp.sku,
            mp.category,
            mp.price,
            mp.liters,
            mp.unit_type,
            mp.units_per_carton,
            mp.image,
            pi.id as inventory_id,
            pi.quantity,
            pi.reorder_level,
            pi.location_id
        FROM product_inventory pi
        JOIN master_products mp ON pi.master_product_id = mp.id
        WHERE pi.id = :product_id
    """), {"product_id": product_id})
    
    row = result.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Workers can only see their location
    if current_user.get("role") == "worker" and row.location_id != current_user.get("location_id"):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return {
        "id": row.inventory_id,
        "master_product_id": row.master_product_id,
        "name": row.name,
        "sku": row.sku,
        "category": row.category,
        "price": float(row.price),
        "liters": float(row.liters or 0),
        "unit_type": row.unit_type,
        "units_per_carton": row.units_per_carton,
        "image": row.image,
        "quantity": row.quantity,
        "min_stock_level": row.reorder_level,
        "location_id": row.location_id
    }

@router.put("/{product_id}")
async def update_product(
    product_id: int,
    product_data: dict,
    current_user: dict = Depends(get_current_admin),  # Admin only
    db: Session = Depends(get_db)
):
    """
    Update product - Admin updates affect master_products (price, name, etc.)
    Quantity updates only affect product_inventory for that location
    """
    print(f"\n📝 UPDATING PRODUCT {product_id}")
    
    # Get the inventory record
    result = db.execute(text("""
        SELECT master_product_id, location_id FROM product_inventory WHERE id = :id
    """), {"id": product_id})
    
    inv_row = result.fetchone()
    if not inv_row:
        raise HTTPException(status_code=404, detail="Product not found")
    
    master_product_id = inv_row.master_product_id
    location_id = inv_row.location_id
    
    # Update master_products (affects ALL locations)
    master_updates = []
    master_params = {"id": master_product_id}
    
    if "name" in product_data:
        master_updates.append("name = :name")
        master_params["name"] = product_data["name"]
    
    if "category" in product_data:
        master_updates.append("category = :category")
        master_params["category"] = product_data["category"]
    
    if "price" in product_data:
        master_updates.append("price = :price")
        master_params["price"] = product_data["price"]
        print(f"   💰 Updating price to ₦{product_data['price']} (affects ALL locations)")
    
    if "liters" in product_data:
        master_updates.append("liters = :liters")
        master_params["liters"] = product_data["liters"]
    
    if "unit_type" in product_data:
        master_updates.append("unit_type = :unit_type")
        master_params["unit_type"] = product_data["unit_type"]
    
    if "units_per_carton" in product_data:
        master_updates.append("units_per_carton = :units_per_carton")
        master_params["units_per_carton"] = product_data["units_per_carton"]
    
    if "image" in product_data:
        master_updates.append("image = :image")
        master_params["image"] = product_data["image"]
    
    if master_updates:
        master_updates.append("updated_at = CURRENT_TIMESTAMP")
        db.execute(text(f"""
            UPDATE master_products 
            SET {', '.join(master_updates)}
            WHERE id = :id
        """), master_params)
        print(f"   ✅ Updated master product definition")
    
    # Update inventory (location-specific)
    inventory_updates = []
    inventory_params = {"id": product_id}
    
    if "quantity" in product_data:
        inventory_updates.append("quantity = :quantity")
        inventory_params["quantity"] = product_data["quantity"]
        print(f"   📦 Updating quantity at location {location_id}")
    
    if "min_stock_level" in product_data:
        inventory_updates.append("reorder_level = :reorder_level")
        inventory_params["reorder_level"] = product_data["min_stock_level"]
    
    if inventory_updates:
        inventory_updates.append("updated_at = CURRENT_TIMESTAMP")
        db.execute(text(f"""
            UPDATE product_inventory 
            SET {', '.join(inventory_updates)}
            WHERE id = :id
        """), inventory_params)
        print(f"   ✅ Updated inventory at this location")
    
    db.commit()
    
    return {"message": "Product updated successfully", "master_product_id": master_product_id}

@router.delete("/{product_id}")
async def delete_product(
    product_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Delete product inventory at a location"""
    result = db.execute(text("""
        DELETE FROM product_inventory WHERE id = :id RETURNING master_product_id
    """), {"id": product_id})
    
    row = result.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Product not found")
    
    db.commit()
    
    return {"message": "Product removed from location"}
