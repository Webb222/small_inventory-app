from fastapi import APIRouter, Depends
from typing import List
from database import get_supabase
from schemas.location import Location
from auth import get_current_user

router = APIRouter()

@router.get("/", response_model=List[Location])
async def get_locations(current_user: dict = Depends(get_current_user)):
    """Get all locations"""
    supabase = get_supabase()
    
    response = supabase.table("locations").select("*").execute()
    
    return response.data

@router.get("/{location_id}", response_model=Location)
async def get_location(location_id: int, current_user: dict = Depends(get_current_user)):
    """Get a single location by ID"""
    supabase = get_supabase()
    
    response = supabase.table("locations").select("*").eq("id", location_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Location not found")
    
    return response.data[0]

@router.get("/{location_id}/summary")
async def get_location_summary(location_id: int, current_user: dict = Depends(get_current_user)):
    """Get comprehensive summary for a location"""
    supabase = get_supabase()
    
    # Workers can only see their own location
    if current_user.get("role") == "worker" and location_id != current_user.get("location_id"):
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get location details
    location_response = supabase.table("locations").select("*").eq("id", location_id).execute()
    
    if not location_response.data:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Location not found")
    
    location = location_response.data[0]
    
    # Get products stats
    products_response = supabase.table("products").select("*").eq("location_id", location_id).execute()
    products = products_response.data
    
    total_products = len(products)
    total_stock = sum(p["quantity"] for p in products)
    low_stock_count = len([p for p in products if p["quantity"] <= p.get("reorder_level", 5)])
    total_inventory_value = sum(p["price"] * p["quantity"] for p in products)
    
    # Get sales stats
    sales_response = supabase.table("sales").select("*").eq("location_id", location_id).execute()
    sales = sales_response.data
    
    total_sales = len(sales)
    total_revenue = sum(s["total_amount"] for s in sales)
    total_units_sold = sum(s["quantity"] for s in sales)
    
    # Get workers count
    workers_response = supabase.table("users").select("id").eq("location_id", location_id).eq("role", "worker").execute()
    workers_count = len(workers_response.data)
    
    return {
        "location": location,
        "products": {
            "total": total_products,
            "total_stock": total_stock,
            "low_stock_count": low_stock_count,
            "total_value": total_inventory_value
        },
        "sales": {
            "total": total_sales,
            "total_revenue": total_revenue,
            "total_units_sold": total_units_sold
        },
        "workers_count": workers_count
    }
