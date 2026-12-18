from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from sqlalchemy.orm import Session
from database import get_db
from models.product import Product as ProductModel
from models.user import User as UserModel
from models.activity_log import ActivityLog as ActivityLogModel
from schemas.product import Product, ProductCreate, ProductUpdate
from auth import get_current_user, get_current_admin

router = APIRouter()

@router.get("/", response_model=List[Product])
async def get_products(
    location_id: Optional[int] = Query(None, description="Filter by location"),
    category: Optional[str] = Query(None, description="Filter by category"),
    low_stock: Optional[bool] = Query(None, description="Filter low stock items"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all products (filtered by location for workers)"""
    print(f"\n📦 FETCHING PRODUCTS FROM DATABASE")
    print(f"User: {current_user.get('username')} (Role: {current_user.get('role')})")
    
    query = db.query(ProductModel)
    
    # Workers can see their own location OR depot location (for requesting stock)
    if current_user.get("role") == "worker":
        if location_id:
            # Allow viewing depot products (location with is_depot=true) or their own location
            from models.location import Location as LocationModel
            depot = db.query(LocationModel).filter(LocationModel.is_depot == True).first()
            
            if depot and location_id == depot.id:
                # Requesting depot products - allow it
                query = query.filter(ProductModel.location_id == location_id)
                print(f"Filter: Location ID = {location_id} (depot products for request)")
            elif location_id == current_user.get("location_id"):
                # Their own location
                query = query.filter(ProductModel.location_id == current_user.get("location_id"))
                print(f"Filter: Location ID = {current_user.get('location_id')} (own location)")
            else:
                # Not allowed to view other locations
                query = query.filter(ProductModel.location_id == current_user.get("location_id"))
                print(f"Filter: Location ID = {current_user.get('location_id')} (restricted to own location)")
        else:
            # No location_id specified - show their own location only
            query = query.filter(ProductModel.location_id == current_user.get("location_id"))
            print(f"Filter: Location ID = {current_user.get('location_id')} (worker restriction)")
    elif location_id:
        # Admins can filter by any location
        query = query.filter(ProductModel.location_id == location_id)
        print(f"Filter: Location ID = {location_id}")
    
    # Category filter
    if category:
        query = query.filter(ProductModel.category == category)
        print(f"Filter: Category = {category}")
    
    # Low stock filter
    if low_stock:
        query = query.filter(ProductModel.quantity <= ProductModel.reorder_level)
        print(f"Filter: Low stock only")
    
    products = query.all()
    print(f"✅ Returning {len(products)} products from PostgreSQL\n")
    
    return products

@router.get("/{product_id}", response_model=Product)
async def get_product(
    product_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a single product by ID"""
    product = db.query(ProductModel).filter(ProductModel.id == product_id).first()
    
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Workers can only see products from their location
    if current_user.get("role") == "worker" and product.location_id != current_user.get("location_id"):
        raise HTTPException(status_code=403, detail="Not authorized to view this product")
    
    return product

@router.post("/", response_model=Product, status_code=201)
async def create_product(
    product: ProductCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new product"""
    # Workers can only create products at their location
    if current_user.get("role") == "worker":
        if product.location_id != current_user.get("location_id"):
            raise HTTPException(
                status_code=403,
                detail="You can only create products at your location"
            )
    
    try:
        # Check if SKU already exists
        existing_product = db.query(ProductModel).filter(ProductModel.sku == product.sku).first()
        if existing_product:
            raise HTTPException(status_code=400, detail="SKU already exists")
        
        # Get user name efficiently
        user = db.query(UserModel.name).filter(UserModel.id == current_user["sub"]).first()
        user_name = user[0] if user else "Unknown"
        
        # Create product and activity log in one transaction
        new_product = ProductModel(
            **product.dict(),
            added_by=user_name
        )
        
        activity_log = ActivityLogModel(
            user_id=current_user["sub"],
            user_name=user_name,
            location_id=product.location_id,
            action="product_add",
            description=f"Added new product: {product.name}"
        )
        
        db.add(new_product)
        db.add(activity_log)
        db.flush()  # Get the product ID without committing
        db.commit()
        
        return new_product
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{product_id}", response_model=Product)
async def update_product(
    product_id: int,
    product_update: ProductUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a product"""
    # Get existing product
    existing_product = db.query(ProductModel).filter(ProductModel.id == product_id).first()
    
    if not existing_product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Workers can only update products at their location
    if current_user.get("role") == "worker":
        if existing_product.location_id != current_user.get("location_id"):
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
        sku_check = db.query(ProductModel).filter(
            ProductModel.sku == update_data["sku"],
            ProductModel.id != product_id
        ).first()
        if sku_check:
            raise HTTPException(status_code=400, detail="SKU already exists")
    
    # Update product
    for field, value in update_data.items():
        setattr(existing_product, field, value)
    
    db.commit()
    db.refresh(existing_product)
    
    # Get user name
    user = db.query(UserModel).filter(UserModel.id == current_user["sub"]).first()
    user_name = user.name if user else "Unknown"
    
    # Log activity
    activity_log = ActivityLogModel(
        user_id=current_user["sub"],
        user_name=user_name,
        location_id=existing_product.location_id,
        action="product_update",
        description=f"Updated product: {existing_product.name}"
    )
    db.add(activity_log)
    db.commit()
    
    return existing_product

@router.delete("/{product_id}")
async def delete_product(
    product_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Delete a product (Admin only)"""
    # Get product before deleting
    product = db.query(ProductModel).filter(ProductModel.id == product_id).first()
    
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product_name = product.name
    location_id = product.location_id
    
    # Delete product
    db.delete(product)
    db.commit()
    
    # Get user name
    user = db.query(UserModel).filter(UserModel.id == current_user["sub"]).first()
    user_name = user.name if user else "Unknown"
    
    # Log activity
    activity_log = ActivityLogModel(
        user_id=current_user["sub"],
        user_name=user_name,
        location_id=location_id,
        action="product_delete",
        description=f"Deleted product: {product_name}"
    )
    db.add(activity_log)
    db.commit()
    
    return {"message": "Product deleted successfully"}

@router.get("/location/{location_id}/stats")
async def get_location_product_stats(
    location_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get product statistics for a location"""
    # Workers can only see their location stats
    if current_user.get("role") == "worker" and location_id != current_user.get("location_id"):
        raise HTTPException(status_code=403, detail="Not authorized")
    
    products = db.query(ProductModel).filter(ProductModel.location_id == location_id).all()
    
    total_products = len(products)
    total_stock = sum(p.quantity for p in products)
    low_stock_count = len([p for p in products if p.quantity <= (p.reorder_level or 5)])
    total_value = sum(p.price * p.quantity for p in products)
    
    return {
        "location_id": location_id,
        "total_products": total_products,
        "total_stock": total_stock,
        "low_stock_count": low_stock_count,
        "total_value": float(total_value)
    }
