"""
Activity Logs Routes - SQLAlchemy
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from database import get_db
from models.activity_log import ActivityLog
from schemas.activity_log import ActivityLogCreate, ActivityLogResponse

router = APIRouter(tags=["activity-logs"])

@router.get("/", response_model=List[ActivityLogResponse])
def get_activity_logs(
    location_id: Optional[int] = None,
    action: Optional[str] = None,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get all activity logs with optional filters"""
    print("\n" + "="*60)
    print("📋 ACTIVITY LOGS REQUEST")
    print("="*60)
    print(f"Location ID: {location_id}")
    print(f"Action: {action}")
    print(f"Limit: {limit}")
    
    try:
        query = db.query(ActivityLog)
        
        if location_id:
            query = query.filter(ActivityLog.location_id == location_id)
        
        if action:
            query = query.filter(ActivityLog.action == action)
        
        logs = query.order_by(ActivityLog.timestamp.desc()).limit(limit).all()
        
        print(f"✅ Found {len(logs)} activity logs")
        return logs
        
    except Exception as e:
        print(f"❌ Error fetching activity logs: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/", response_model=ActivityLogResponse)
def create_activity_log(log: ActivityLogCreate, db: Session = Depends(get_db)):
    """Create a new activity log entry"""
    print("\n" + "="*60)
    print("📝 NEW ACTIVITY LOG")
    print("="*60)
    print(f"User: {log.user_name} (ID: {log.user_id})")
    print(f"Action: {log.action}")
    print(f"Description: {log.description}")
    print(f"Location: {log.location_name} (ID: {log.location_id})")
    
    try:
        # Create new activity log
        db_log = ActivityLog(
            user_id=log.user_id,
            user_name=log.user_name,
            user_role=log.user_role,
            location_id=log.location_id,
            location_name=log.location_name,
            action=log.action,
            description=log.description,
            timestamp=datetime.utcnow()
        )
        
        db.add(db_log)
        db.commit()
        db.refresh(db_log)
        
        print(f"✅ ACTIVITY LOG SAVED TO DATABASE (ID: {db_log.id})")
        print("="*60 + "\n")
        
        return db_log
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error creating activity log: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/all")
def clear_all_logs(db: Session = Depends(get_db)):
    """Clear all activity logs (admin only)"""
    print("\n" + "="*60)
    print("🗑️  CLEARING ALL ACTIVITY LOGS")
    print("="*60)
    
    try:
        count = db.query(ActivityLog).delete()
        db.commit()
        
        print(f"✅ Deleted {count} activity logs")
        print("="*60 + "\n")
        
        return {"message": f"Cleared {count} activity logs", "count": count}
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error clearing logs: {e}")
        raise HTTPException(status_code=500, detail=str(e))
