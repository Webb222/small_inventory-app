from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime
from database import get_db
from routes.auth import get_current_user

router = APIRouter()

# Pydantic models
class TransferCreate(BaseModel):
    product_id: int
    from_location_id: int
    to_location_id: int
    quantity: int
    unit_type: str = "cartons"
    conversion_rate: int = 1
    notes: Optional[str] = None

class TransferResponse(BaseModel):
    id: int
    transfer_number: str
    product_id: int
    product_name: str
    product_sku: str
    from_location_id: int
    from_location_name: str
    to_location_id: int
    to_location_name: str
    quantity: int
    unit_type: str
    conversion_rate: int
    retail_units: Optional[int]
    status: str
    initiated_by: Optional[int]
    initiated_by_name: Optional[str]
    notes: Optional[str]
    created_at: datetime
    approved_at: Optional[datetime]
    received_at: Optional[datetime]

    class Config:
        from_attributes = True

# Generate transfer number
def generate_transfer_number(db: Session) -> str:
    result = db.execute(text("SELECT COUNT(*) FROM stock_transfers")).fetchone()
    count = result[0] + 1
    return f"TRF-{count:06d}"

# Create transfer (Depot → Retail)
@router.post("/", response_model=dict)
def create_transfer(transfer: TransferCreate, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    try:
        # Verify source location has enough stock
        stock_check = db.execute(
            text("SELECT quantity FROM products WHERE id = :product_id AND location_id = :location_id"),
            {"product_id": transfer.product_id, "location_id": transfer.from_location_id}
        ).fetchone()
        
        if not stock_check:
            raise HTTPException(status_code=404, detail="Product not found at source location")
        
        if stock_check[0] < transfer.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock. Available: {stock_check[0]}")
        
        # Calculate retail units
        retail_units = transfer.quantity * transfer.conversion_rate
        
        # Generate transfer number
        transfer_number = generate_transfer_number(db)
        
        # Create transfer record
        result = db.execute(
            text("""
                INSERT INTO stock_transfers 
                (transfer_number, product_id, from_location_id, to_location_id, quantity, 
                 unit_type, conversion_rate, retail_units, status, initiated_by, notes)
                VALUES (:transfer_number, :product_id, :from_location_id, :to_location_id, 
                        :quantity, :unit_type, :conversion_rate, :retail_units, 'pending', :initiated_by, :notes)
                RETURNING id
            """),
            {
                "transfer_number": transfer_number,
                "product_id": transfer.product_id,
                "from_location_id": transfer.from_location_id,
                "to_location_id": transfer.to_location_id,
                "quantity": transfer.quantity,
                "unit_type": transfer.unit_type,
                "conversion_rate": transfer.conversion_rate,
                "retail_units": retail_units,
                "initiated_by": current_user['sub'],  # JWT uses 'sub' for user ID
                "notes": transfer.notes
            }
        )
        
        transfer_id = result.fetchone()[0]
        db.commit()
        
        return {
            "id": transfer_id,
            "transfer_number": transfer_number,
            "message": "Transfer initiated successfully",
            "status": "pending"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# Get all transfers
@router.get("/", response_model=List[dict])
def get_transfers(
    status: Optional[str] = None,
    location_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        query = """
            SELECT 
                st.id, st.transfer_number, st.product_id, p.name as product_name, 
                p.sku as product_sku, st.from_location_id, l1.name as from_location_name,
                st.to_location_id, l2.name as to_location_name, st.quantity, st.unit_type,
                st.conversion_rate, st.retail_units, st.status, st.initiated_by,
                u.name as initiated_by_name, l3.name as initiated_by_location, 
                st.notes, st.created_at, st.approved_at, st.received_at
            FROM stock_transfers st
            JOIN products p ON st.product_id = p.id
            JOIN locations l1 ON st.from_location_id = l1.id
            JOIN locations l2 ON st.to_location_id = l2.id
            LEFT JOIN users u ON st.initiated_by = u.id
            LEFT JOIN locations l3 ON u.location_id = l3.id
            WHERE 1=1
        """
        
        params = {}
        
        if status:
            query += " AND st.status = :status"
            params["status"] = status
        
        if location_id:
            query += " AND (st.from_location_id = :location_id OR st.to_location_id = :location_id)"
            params["location_id"] = location_id
        
        # Non-admin users only see their location's transfers
        if current_user['role'] != 'admin':
            query += " AND (st.from_location_id = :user_location_id OR st.to_location_id = :user_location_id)"
            params["user_location_id"] = current_user['location_id']
        
        query += " ORDER BY st.created_at DESC"
        
        result = db.execute(text(query), params)
        transfers = []
        
        for row in result:
            transfers.append({
                "id": row[0],
                "transfer_number": row[1],
                "product_id": row[2],
                "product_name": row[3],
                "product_sku": row[4],
                "from_location_id": row[5],
                "from_location_name": row[6],
                "to_location_id": row[7],
                "to_location_name": row[8],
                "quantity": row[9],
                "unit_type": row[10],
                "conversion_rate": row[11],
                "retail_units": row[12],
                "status": row[13],
                "initiated_by": row[14],
                "initiated_by_name": row[15],
                "initiated_by_location": row[16],
                "notes": row[17],
                "created_at": row[18],
                "approved_at": row[19],
                "received_at": row[20]
            })
        
        return transfers
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Approve transfer (Depot manager)
@router.post("/{transfer_id}/approve", response_model=dict)
def approve_transfer(transfer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    try:
        # Check if user is from depot
        location = db.execute(
            text("SELECT is_depot FROM locations WHERE id = :location_id"),
            {"location_id": current_user['location_id']}
        ).fetchone()
        
        if not location or not location[0]:
            raise HTTPException(status_code=403, detail="Only depot staff can approve transfers")
        
        # Get transfer details
        transfer = db.execute(
            text("SELECT from_location_id, product_id, quantity FROM stock_transfers WHERE id = :id AND status = 'pending'"),
            {"id": transfer_id}
        ).fetchone()
        
        if not transfer:
            raise HTTPException(status_code=404, detail="Transfer not found or already processed")
        
        # Deduct stock from depot
        db.execute(
            text("UPDATE products SET quantity = quantity - :quantity WHERE id = :product_id AND location_id = :location_id"),
            {"quantity": transfer[2], "product_id": transfer[1], "location_id": transfer[0]}
        )
        
        # Update transfer status
        db.execute(
            text("UPDATE stock_transfers SET status = 'approved', approved_by = :user_id, approved_at = CURRENT_TIMESTAMP WHERE id = :id"),
            {"user_id": current_user['sub'], "id": transfer_id}  # JWT uses 'sub' for user ID
        )
        
        db.commit()
        
        return {"message": "Transfer approved successfully", "status": "approved"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# Receive transfer (Retail store)
@router.post("/{transfer_id}/receive", response_model=dict)
def receive_transfer(transfer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    try:
        # Get transfer details
        transfer = db.execute(
            text("""
                SELECT to_location_id, product_id, retail_units, quantity 
                FROM stock_transfers 
                WHERE id = :id AND status = 'approved'
            """),
            {"id": transfer_id}
        ).fetchone()
        
        if not transfer:
            raise HTTPException(status_code=404, detail="Transfer not found or not approved yet")
        
        # Verify user is from destination location
        if current_user['location_id'] != transfer[0]:
            raise HTTPException(status_code=403, detail="You can only receive transfers to your location")
        
        # Check if product exists at destination (by SKU and location, not just ID)
        # Get the SKU first
        product_info = db.execute(
            text("SELECT sku FROM products WHERE id = :product_id"),
            {"product_id": transfer[1]}
        ).fetchone()
        
        if not product_info:
            raise HTTPException(status_code=404, detail="Source product not found")
        
        product_sku = product_info[0]
        
        # Check if product with same SKU exists at destination location
        existing = db.execute(
            text("SELECT id FROM products WHERE sku = :sku AND location_id = :location_id"),
            {"sku": product_sku, "location_id": transfer[0]}
        ).fetchone()
        
        if existing:
            # Add to existing stock (use retail units)
            db.execute(
                text("UPDATE products SET quantity = quantity + :quantity WHERE sku = :sku AND location_id = :location_id"),
                {"quantity": transfer[2], "sku": product_sku, "location_id": transfer[0]}
            )
        else:
            # Create new product entry at this location (copy from source)
            db.execute(
                text("""
                    INSERT INTO products (name, sku, category, price, quantity, units_per_carton, location_id, reorder_level, image, added_by)
                    SELECT name, sku, category, price, :quantity, units_per_carton, :location_id, reorder_level, image, added_by
                    FROM products 
                    WHERE id = :product_id
                    LIMIT 1
                """),
                {"quantity": transfer[2], "location_id": transfer[0], "product_id": transfer[1]}
            )
        
        # Update transfer status
        db.execute(
            text("UPDATE stock_transfers SET status = 'received', received_by = :user_id, received_at = CURRENT_TIMESTAMP WHERE id = :id"),
            {"user_id": current_user['sub'], "id": transfer_id}  # JWT uses 'sub' for user ID
        )
        
        db.commit()
        
        return {"message": "Transfer received successfully", "status": "received", "units_added": transfer[2]}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# Cancel transfer
@router.post("/{transfer_id}/cancel", response_model=dict)
def cancel_transfer(transfer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    try:
        # Get transfer
        transfer = db.execute(
            text("SELECT status, from_location_id, product_id, quantity FROM stock_transfers WHERE id = :id"),
            {"id": transfer_id}
        ).fetchone()
        
        if not transfer:
            raise HTTPException(status_code=404, detail="Transfer not found")
        
        if transfer[0] == 'received':
            raise HTTPException(status_code=400, detail="Cannot cancel completed transfer")
        
        # If approved, return stock to depot
        if transfer[0] == 'approved':
            db.execute(
                text("UPDATE products SET quantity = quantity + :quantity WHERE id = :product_id AND location_id = :location_id"),
                {"quantity": transfer[3], "product_id": transfer[2], "location_id": transfer[1]}
            )
        
        # Update status
        db.execute(
            text("UPDATE stock_transfers SET status = 'cancelled' WHERE id = :id"),
            {"id": transfer_id}
        )
        
        db.commit()
        
        return {"message": "Transfer cancelled successfully", "status": "cancelled"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
