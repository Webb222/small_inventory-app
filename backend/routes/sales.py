from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from datetime import datetime
from database import get_supabase
from schemas.sale import Sale, SaleCreate
from auth import get_current_user

router = APIRouter()

@router.get("/", response_model=List[Sale])
async def get_sales(
    location_id: Optional[int] = Query(None, description="Filter by location"),
    start_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    limit: int = Query(100, ge=1, le=1000),
    current_user: dict = Depends(get_current_user)
):
    """Get all sales (filtered by location for workers)"""
    supabase = get_supabase()
    
    query = supabase.table("sales").select("*").order("created_at", desc=True).limit(limit)
    
    # Workers can only see their location sales
    if current_user.get("role") == "worker":
        query = query.eq("location_id", current_user.get("location_id"))
    elif location_id:
        query = query.eq("location_id", location_id)
    
    response = query.execute()
    sales = response.data
    
    # Date filtering (client-side for simplicity)
    if start_date:
        start = datetime.fromisoformat(start_date)
        sales = [s for s in sales if datetime.fromisoformat(s["created_at"].replace("Z", "+00:00")) >= start]
    
    if end_date:
        end = datetime.fromisoformat(end_date)
        sales = [s for s in sales if datetime.fromisoformat(s["created_at"].replace("Z", "+00:00")) <= end]
    
    return sales

@router.get("/{sale_id}", response_model=Sale)
async def get_sale(sale_id: int, current_user: dict = Depends(get_current_user)):
    """Get a single sale by ID"""
    supabase = get_supabase()
    
    response = supabase.table("sales").select("*").eq("id", sale_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Sale not found")
    
    sale = response.data[0]
    
    # Workers can only see sales from their location
    if current_user.get("role") == "worker" and sale["location_id"] != current_user.get("location_id"):
        raise HTTPException(status_code=403, detail="Not authorized to view this sale")
    
    return sale

@router.post("/", response_model=Sale, status_code=201)
async def create_sale(sale: SaleCreate, current_user: dict = Depends(get_current_user)):
    """Record a new sale"""
    supabase = get_supabase()
    
    # Workers can only create sales at their location
    if current_user.get("role") == "worker":
        if sale.location_id != current_user.get("location_id"):
            raise HTTPException(
                status_code=403,
                detail="You can only record sales at your location"
            )
    
    # Get product
    product_response = supabase.table("products").select("*").eq("id", sale.product_id).execute()
    
    if not product_response.data:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product = product_response.data[0]
    
    # Check if product belongs to the specified location
    if product["location_id"] != sale.location_id:
        raise HTTPException(status_code=400, detail="Product does not belong to this location")
    
    # Check stock availability
    if product["quantity"] < sale.quantity:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient stock. Only {product['quantity']} units available"
        )
    
    # Get location name
    location_response = supabase.table("locations").select("name").eq("id", sale.location_id).execute()
    location_name = location_response.data[0]["name"] if location_response.data else "Unknown"
    
    # Get user name
    user_response = supabase.table("users").select("name").eq("id", current_user["sub"]).execute()
    user_name = user_response.data[0]["name"] if user_response.data else "Unknown"
    
    # Calculate stock before and after
    stock_before = product["quantity"]
    stock_after = stock_before - sale.quantity
    
    # Generate invoice number
    invoice_number = f"INV-{datetime.now().strftime('%Y%m%d%H%M%S')}"
    
    # Create sale record
    new_sale = {
        "invoice_number": invoice_number,
        "product_id": sale.product_id,
        "product_name": product["name"],
        "customer_name": sale.customer_name,
        "quantity": sale.quantity,
        "unit_price": sale.unit_price,
        "total_amount": sale.total_amount,
        "stock_before": stock_before,
        "stock_after": stock_after,
        "location_id": sale.location_id,
        "location_name": location_name,
        "sold_by": user_name,
        "notes": sale.notes
    }
    
    sale_response = supabase.table("sales").insert(new_sale).execute()
    
    if not sale_response.data:
        raise HTTPException(status_code=500, detail="Failed to record sale")
    
    # Update product quantity
    supabase.table("products").update({"quantity": stock_after}).eq("id", sale.product_id).execute()
    
    # Log activity
    supabase.table("activity_logs").insert({
        "user_id": current_user["sub"],
        "user_name": user_name,
        "location_id": sale.location_id,
        "location_name": location_name,
        "action": "sale",
        "description": f"Sale recorded: {product['name']} x{sale.quantity} - ₦{sale.total_amount:,.2f}"
    }).execute()
    
    return sale_response.data[0]

@router.get("/stats/revenue")
async def get_revenue_stats(
    location_id: Optional[int] = Query(None, description="Filter by location"),
    period: str = Query("today", description="Period: today, week, month, year"),
    current_user: dict = Depends(get_current_user)
):
    """Get revenue statistics"""
    supabase = get_supabase()
    
    query = supabase.table("sales").select("*")
    
    # Workers can only see their location
    if current_user.get("role") == "worker":
        query = query.eq("location_id", current_user.get("location_id"))
    elif location_id:
        query = query.eq("location_id", location_id)
    
    response = query.execute()
    sales = response.data
    
    # Calculate stats
    total_revenue = sum(s["total_amount"] for s in sales)
    total_sales = len(sales)
    total_units = sum(s["quantity"] for s in sales)
    avg_order_value = total_revenue / total_sales if total_sales > 0 else 0
    
    return {
        "total_revenue": total_revenue,
        "total_sales": total_sales,
        "total_units": total_units,
        "avg_order_value": avg_order_value
    }
