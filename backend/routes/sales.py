"""
Sales Routes - SQLAlchemy
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone

from database import get_db
from models.sale import Sale
from models.product_inventory import ProductInventory
from models.master_product import MasterProduct
from schemas.sale import SaleCreate, SaleResponse
from auth import get_current_user

router = APIRouter()

@router.post("/", response_model=SaleResponse, status_code=201)
async def create_sale(
    sale: SaleCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new sale and update product inventory quantity"""
    try:
        # Use with_for_update() to lock the row during transaction (prevents race conditions)
        inventory = db.query(ProductInventory).filter(
            ProductInventory.id == sale.inventory_id
        ).with_for_update().first()
        
        if not inventory:
            raise HTTPException(status_code=404, detail="Product inventory not found")
        
        if inventory.quantity < sale.quantity:
            raise HTTPException(
                status_code=400, 
                detail=f"Insufficient stock. Only {inventory.quantity} units available"
            )
        
        # Capture stock before sale
        stock_before = inventory.quantity
        
        # Update inventory quantity
        inventory.quantity -= sale.quantity
        
        # Capture stock after sale
        stock_after = inventory.quantity
        
        db_sale = Sale(
            invoice_number=sale.invoice_number,
            inventory_id=sale.inventory_id,
            product_name=sale.product_name,
            customer_name=sale.customer_name,
            quantity=sale.quantity,
            unit_price=sale.unit_price,
            total_amount=sale.total_amount,
            payment_method=sale.payment_method,
            location_id=sale.location_id,
            sold_by=current_user.get('username'),
            stock_before=stock_before,
            stock_after=stock_after,
            notes=sale.notes,
            sale_date=datetime.now(timezone.utc)
        )
        
        db.add(db_sale)
        db.flush()  # Flush to get the sale ID without committing yet
        
        # Commit both operations together
        db.commit()
        
        # Refresh to ensure all fields are loaded
        db.refresh(db_sale)
        
        print(f"✅ Sale created successfully!")
        print(f"   Invoice: {db_sale.invoice_number}")
        print(f"   Stock Before: {db_sale.stock_before}")
        print(f"   Stock After: {db_sale.stock_after}")
        
        return db_sale
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/", response_model=List[SaleResponse])
def get_sales(
    location_id: Optional[int] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all sales with optional filters"""
    print("\n📊 FETCHING SALES FROM DATABASE")
    print(f"User: {current_user.get('username')} (Role: {current_user.get('role')})")
    
    query = db.query(Sale)
    
    # Workers can only see their location
    if current_user.get("role") == "worker":
        query = query.filter(Sale.location_id == current_user.get("location_id"))
        print(f"Filter: Location ID = {current_user.get('location_id')} (worker restriction)")
    elif location_id:
        query = query.filter(Sale.location_id == location_id)
        print(f"Filter: Location ID = {location_id}")
    
    # Date filters
    if start_date:
        query = query.filter(Sale.sale_date >= start_date)
    if end_date:
        query = query.filter(Sale.sale_date <= end_date)
    
    sales = query.order_by(Sale.sale_date.desc()).all()
    
    print(f"✅ Returning {len(sales)} sales from PostgreSQL")
    
    # Debug: Check if stock values are present
    if sales:
        first_sale = sales[0]
        print(f"🔍 First sale stock_before: {first_sale.stock_before}")
        print(f"🔍 First sale stock_after: {first_sale.stock_after}")
    print()
    
    return sales


@router.get("/{sale_id}", response_model=SaleResponse)
def get_sale(
    sale_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a single sale by ID"""
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    
    # Workers can only see sales from their location
    if current_user.get("role") == "worker" and sale.location_id != current_user.get("location_id"):
        raise HTTPException(status_code=403, detail="Not authorized to view this sale")
    
    return sale
