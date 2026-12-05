from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from database import get_supabase
from schemas.product import Product, ProductCreate, ProductUpdate
from auth import get_current_user, get_current_admin

router = APIRouter()

@router.get("/", response_model=List[Product])
async def get_products(
    location_id: Optional[int] = Query(None, description="Filter by location"),
    category: Optional[str] = Query(None, description="Filter by category"),
    low_stock: Optional[bool] = Query(None, description="Filter low stock items"),
    current_user: dict = Depends(get_current_user)
):
    """Get all products (filtered by location for workers)"""
    supabase = get_supabase()
    
    query = supabase.table("products").select("*")
    
    # Workers can only see their location
    if current_user.get("role") == "worker":
        query = query.eq("location_id", current_user.get("location_id"))
    elif location_id:
        # Admins can filter by location
        query = query.eq("location_id", location_id)
    
    # Category filter
    if category:
        query = query.eq("category", category)
    
    response = query.execute()
    products = response.data
    
    # Low stock filter (client-side since it involves comparison)
    if low_stock:
        products = [p for p in products if p["quantity"] <= p.get("reorder_level", 5)]
    
    return products

@router.get("/{product_id}", response_model=Product)
async def get_product(product_id: int, current_user: dict = Depends(get_current_user)):
    """Get a single product by ID"""
    supabase = get_supabase()
    
    response = supabase.table("products").select("*").eq("id", product_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product = response.data[0]
    
    # Workers can only see products from their location
    if current_user.get("role") == "worker" and product["location_id"] != current_user.get("location_id"):
        raise HTTPException(status_code=403, detail="Not authorized to view this product")
    
    return product

@router.post("/", response_model=Product, status_code=201)
async def create_product(product: ProductCreate, current_user: dict = Depends(get_current_user)):
    """Create a new product"""
    supabase = get_supabase()
    
    # Workers can only create products at their location
    if current_user.get("role") == "worker":
        if product.location_id != current_user.get("location_id"):
            raise HTTPException(
                status_code=403,
                detail="You can only create products at your location"
            )
    
    # Check if SKU already exists
    response = supabase.table("products").select("id").eq("sku", product.sku).execute()
    if response.data:
        raise HTTPException(status_code=400, detail="SKU already exists")
    
    # Get user name
    user_response = supabase.table("users").select("name").eq("id", current_user["sub"]).execute()
    user_name = user_response.data[0]["name"] if user_response.data else "Unknown"
    
    # Create product
    new_product = {
        **product.dict(),
        "added_by": user_name
    }
    
    response = supabase.table("products").insert(new_product).execute()
    
    if not response.data:
        raise HTTPException(status_code=500, detail="Failed to create product")
    
    created_product = response.data[0]
    
    # Log activity
    supabase.table("activity_logs").insert({
        "user_id": current_user["sub"],
        "user_name": user_name,
        "location_id": product.location_id,
        "action": "product_add",
        "description": f"Added new product: {product.name}"
    }).execute()
    
    return created_product

@router.put("/{product_id}", response_model=Product)
async def update_product(
    product_id: int,
    product_update: ProductUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a product"""
    supabase = get_supabase()
    
    # Get existing product
    response = supabase.table("products").select("*").eq("id", product_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Product not found")
    
    existing_product = response.data[0]
    
    # Workers can only update products at their location
    if current_user.get("role") == "worker":
        if existing_product["location_id"] != current_user.get("location_id"):
            raise HTTPException(
                status_code=403,
                detail="You can only update products at your location"
            )
    
    # Update only provided fields
    update_data = product_update.dict(exclude_unset=True)
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    # Check SKU uniqueness if updating SKU
    if "sku" in update_data:
        sku_response = supabase.table("products").select("id").eq("sku", update_data["sku"]).neq("id", product_id).execute()
        if sku_response.data:
            raise HTTPException(status_code=400, detail="SKU already exists")
    
    # Update product
    response = supabase.table("products").update(update_data).eq("id", product_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=500, detail="Failed to update product")
    
    # Get user name
    user_response = supabase.table("users").select("name").eq("id", current_user["sub"]).execute()
    user_name = user_response.data[0]["name"] if user_response.data else "Unknown"
    
    # Log activity
    supabase.table("activity_logs").insert({
        "user_id": current_user["sub"],
        "user_name": user_name,
        "location_id": existing_product["location_id"],
        "action": "product_update",
        "description": f"Updated product: {existing_product['name']}"
    }).execute()
    
    return response.data[0]

@router.delete("/{product_id}")
async def delete_product(product_id: int, current_user: dict = Depends(get_current_admin)):
    """Delete a product (Admin only)"""
    supabase = get_supabase()
    
    # Get product before deleting
    response = supabase.table("products").select("*").eq("id", product_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product = response.data[0]
    
    # Delete product
    supabase.table("products").delete().eq("id", product_id).execute()
    
    # Get user name
    user_response = supabase.table("users").select("name").eq("id", current_user["sub"]).execute()
    user_name = user_response.data[0]["name"] if user_response.data else "Unknown"
    
    # Log activity
    supabase.table("activity_logs").insert({
        "user_id": current_user["sub"],
        "user_name": user_name,
        "location_id": product["location_id"],
        "action": "product_delete",
        "description": f"Deleted product: {product['name']}"
    }).execute()
    
    return {"message": "Product deleted successfully"}

@router.get("/location/{location_id}/stats")
async def get_location_product_stats(
    location_id: int,
    current_user: dict = Depends(get_current_user)
):
    """Get product statistics for a location"""
    supabase = get_supabase()
    
    # Workers can only see their location stats
    if current_user.get("role") == "worker" and location_id != current_user.get("location_id"):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    response = supabase.table("products").select("*").eq("location_id", location_id).execute()
    products = response.data
    
    total_products = len(products)
    total_stock = sum(p["quantity"] for p in products)
    low_stock_count = len([p for p in products if p["quantity"] <= p.get("reorder_level", 5)])
    total_value = sum(p["price"] * p["quantity"] for p in products)
    
    return {
        "location_id": location_id,
        "total_products": total_products,
        "total_stock": total_stock,
        "low_stock_count": low_stock_count,
        "total_value": total_value
    }
