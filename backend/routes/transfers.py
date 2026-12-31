from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime
from database import get_db
from routes.auth import get_current_user
from models.product_inventory import ProductInventory
from models.master_product import MasterProduct
from models.location import Location
from models.user import User

router = APIRouter()

# Pydantic models
class TransferCreate(BaseModel):
    inventory_id: int  # Source inventory record ID (depot product)
    quantity: int
    unit_type: str = "cartons"
    conversion_rate: int = 1
    notes: Optional[str] = None

class TransferResponse(BaseModel):
    id: int
    transfer_number: str
    inventory_id: int
    master_product_id: int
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

    class Config:
        from_attributes = True

# Generate transfer number
def generate_transfer_number(db: Session) -> str:
    result = db.execute(text("SELECT COUNT(*) FROM stock_transfers")).fetchone()
    count = result[0] + 1
    return f"TRF-{count:06d}"

# Create transfer request (Worker → Depot)
@router.post("/", response_model=dict)
def create_transfer(transfer: TransferCreate, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    try:
        # Get source inventory record (depot)
        source_inventory = db.query(ProductInventory).filter(
            ProductInventory.id == transfer.inventory_id
        ).first()
        
        if not source_inventory:
            raise HTTPException(status_code=404, detail="Product not found at depot")
        
        # Verify enough stock
        if source_inventory.quantity < transfer.quantity:
            raise HTTPException(
                status_code=400, 
                detail=f"Insufficient stock. Available: {source_inventory.quantity}"
            )
        
        # Get master product details
        master_product = db.query(MasterProduct).filter(
            MasterProduct.id == source_inventory.master_product_id
        ).first()
        
        if not master_product:
            raise HTTPException(status_code=404, detail="Master product not found")
        
        # Get requesting user's location
        to_location_id = current_user.get('location_id')
        
        # Calculate retail units
        retail_units = transfer.quantity * transfer.conversion_rate
        
        # Generate transfer number
        transfer_number = generate_transfer_number(db)
        
        # Create transfer record
        result = db.execute(
            text("""
                INSERT INTO stock_transfers 
                (transfer_number, inventory_id, master_product_id, from_location_id, to_location_id, 
                 quantity, unit_type, conversion_rate, retail_units, status, initiated_by, notes, created_at)
                VALUES (:transfer_number, :inventory_id, :master_product_id, :from_location_id, :to_location_id, 
                        :quantity, :unit_type, :conversion_rate, :retail_units, 'pending', :initiated_by, :notes, CURRENT_TIMESTAMP)
                RETURNING id
            """),
            {
                "transfer_number": transfer_number,
                "inventory_id": transfer.inventory_id,
                "master_product_id": source_inventory.master_product_id,
                "from_location_id": source_inventory.location_id,
                "to_location_id": to_location_id,
                "quantity": transfer.quantity,
                "unit_type": transfer.unit_type,
                "conversion_rate": transfer.conversion_rate,
                "retail_units": retail_units,
                "initiated_by": current_user['sub'],
                "notes": transfer.notes
            }
        )
        
        transfer_id = result.fetchone()[0]
        db.commit()
        
        return {
            "id": transfer_id,
            "transfer_number": transfer_number,
            "message": "Transfer request submitted successfully",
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
                st.id, st.transfer_number, st.inventory_id, st.master_product_id,
                mp.name as product_name, mp.sku as product_sku,
                st.from_location_id, l1.name as from_location_name,
                st.to_location_id, l2.name as to_location_name,
                st.quantity, st.unit_type, st.conversion_rate, st.retail_units,
                st.status, 
                st.initiated_by, u1.name as initiated_by_name,
                st.approved_by, u2.name as approved_by_name,
                st.received_by, u3.name as received_by_name,
                st.notes, st.created_at, st.approved_at, st.received_at
            FROM stock_transfers st
            JOIN master_products mp ON st.master_product_id = mp.id
            JOIN locations l1 ON st.from_location_id = l1.id
            JOIN locations l2 ON st.to_location_id = l2.id
            LEFT JOIN users u1 ON st.initiated_by = u1.id
            LEFT JOIN users u2 ON st.approved_by = u2.id
            LEFT JOIN users u3 ON st.received_by = u3.id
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
                "inventory_id": row[2],
                "master_product_id": row[3],
                "product_name": row[4],
                "product_sku": row[5],
                "from_location_id": row[6],
                "from_location_name": row[7],
                "to_location_id": row[8],
                "to_location_name": row[9],
                "quantity": row[10],
                "unit_type": row[11],
                "conversion_rate": row[12],
                "retail_units": row[13],
                "status": row[14],
                "initiated_by": row[15],
                "initiated_by_name": row[16],
                "approved_by": row[17],
                "approved_by_name": row[18],
                "received_by": row[19],
                "received_by_name": row[20],
                "notes": row[21],
                "created_at": row[22],
                "approved_at": row[23],
                "received_at": row[24]
            })
        
        return transfers
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Get single transfer
@router.get("/{transfer_id}", response_model=dict)
def get_transfer(transfer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    try:
        result = db.execute(
            text("""
                SELECT 
                    st.id, st.transfer_number, st.inventory_id, st.master_product_id,
                    mp.name as product_name, mp.sku as product_sku,
                    st.from_location_id, l1.name as from_location_name,
                    st.to_location_id, l2.name as to_location_name,
                    st.quantity, st.unit_type, st.conversion_rate, st.retail_units,
                    st.status, st.initiated_by, u.name as initiated_by_name,
                    st.notes, st.created_at
                FROM stock_transfers st
                JOIN master_products mp ON st.master_product_id = mp.id
                JOIN locations l1 ON st.from_location_id = l1.id
                JOIN locations l2 ON st.to_location_id = l2.id
                LEFT JOIN users u ON st.initiated_by = u.id
                WHERE st.id = :id
            """),
            {"id": transfer_id}
        ).fetchone()
        
        if not result:
            raise HTTPException(status_code=404, detail="Transfer not found")
        
        return {
            "id": result[0],
            "transfer_number": result[1],
            "inventory_id": result[2],
            "master_product_id": result[3],
            "product_name": result[4],
            "product_sku": result[5],
            "from_location_id": result[6],
            "from_location_name": result[7],
            "to_location_id": result[8],
            "to_location_name": result[9],
            "quantity": result[10],
            "unit_type": result[11],
            "conversion_rate": result[12],
            "retail_units": result[13],
            "status": result[14],
            "initiated_by": result[15],
            "initiated_by_name": result[16],
            "notes": result[17],
            "created_at": result[18]
        }
    except HTTPException:
        raise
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
            text("""
                SELECT inventory_id, quantity, status 
                FROM stock_transfers 
                WHERE id = :id
            """),
            {"id": transfer_id}
        ).fetchone()
        
        if not transfer:
            raise HTTPException(status_code=404, detail="Transfer not found")
        
        if transfer[2] != 'pending':
            raise HTTPException(status_code=400, detail="Transfer already processed")
        
        # Deduct stock from depot inventory
        updated = db.execute(
            text("""
                UPDATE product_inventory 
                SET quantity = quantity - :quantity 
                WHERE id = :inventory_id AND quantity >= :quantity
                RETURNING quantity
            """),
            {"quantity": transfer[1], "inventory_id": transfer[0]}
        ).fetchone()
        
        if not updated:
            raise HTTPException(status_code=400, detail="Insufficient stock or inventory not found")
        
        # Update transfer status
        db.execute(
            text("""
                UPDATE stock_transfers 
                SET status = 'approved', approved_by = :user_id, approved_at = CURRENT_TIMESTAMP 
                WHERE id = :id
            """),
            {"user_id": current_user['sub'], "id": transfer_id}
        )
        
        db.commit()
        
        return {"message": "Transfer approved successfully", "status": "approved"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# Receive transfer (Retail worker)
@router.post("/{transfer_id}/receive", response_model=dict)
def receive_transfer(transfer_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    try:
        # Get transfer details
        transfer = db.execute(
            text("""
                SELECT to_location_id, master_product_id, retail_units, status 
                FROM stock_transfers 
                WHERE id = :id
            """),
            {"id": transfer_id}
        ).fetchone()
        
        if not transfer:
            raise HTTPException(status_code=404, detail="Transfer not found")
        
        if transfer[3] != 'approved':
            raise HTTPException(status_code=400, detail="Transfer not approved yet")
        
        # Verify user is from destination location
        if current_user['location_id'] != transfer[0]:
            raise HTTPException(status_code=403, detail="You can only receive transfers to your location")
        
        # Check if inventory record exists for this product at destination
        existing_inventory = db.query(ProductInventory).filter(
            ProductInventory.master_product_id == transfer[1],
            ProductInventory.location_id == transfer[0]
        ).first()
        
        if existing_inventory:
            # Add to existing inventory
            existing_inventory.quantity += transfer[2]  # retail_units
        else:
            # Create new inventory record
            new_inventory = ProductInventory(
                master_product_id=transfer[1],
                location_id=transfer[0],
                quantity=transfer[2],  # retail_units
                reorder_level=5,
                added_by=current_user.get('username')
            )
            db.add(new_inventory)
        
        # Update transfer status
        db.execute(
            text("""
                UPDATE stock_transfers 
                SET status = 'received', received_by = :user_id, received_at = CURRENT_TIMESTAMP 
                WHERE id = :id
            """),
            {"user_id": current_user['sub'], "id": transfer_id}
        )
        
        db.commit()
        
        return {
            "message": "Transfer received successfully", 
            "status": "received", 
            "units_added": transfer[2]
        }
        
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
            text("SELECT status, inventory_id, quantity FROM stock_transfers WHERE id = :id"),
            {"id": transfer_id}
        ).fetchone()
        
        if not transfer:
            raise HTTPException(status_code=404, detail="Transfer not found")
        
        if transfer[0] == 'received':
            raise HTTPException(status_code=400, detail="Cannot cancel completed transfer")
        
        # If approved, return stock to depot
        if transfer[0] == 'approved':
            db.execute(
                text("""
                    UPDATE product_inventory 
                    SET quantity = quantity + :quantity 
                    WHERE id = :inventory_id
                """),
                {"quantity": transfer[2], "inventory_id": transfer[1]}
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
