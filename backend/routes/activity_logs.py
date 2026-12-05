from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from database import get_supabase
from auth import get_current_user, get_current_admin

router = APIRouter()

@router.get("/")
async def get_activity_logs(
    location_id: Optional[int] = Query(None, description="Filter by location"),
    action: Optional[str] = Query(None, description="Filter by action type"),
    limit: int = Query(100, ge=1, le=1000),
    current_user: dict = Depends(get_current_user)
):
    """Get activity logs"""
    supabase = get_supabase()
    
    query = supabase.table("activity_logs").select("*").order("created_at", desc=True).limit(limit)
    
    # Workers can only see their own logs
    if current_user.get("role") == "worker":
        query = query.eq("user_id", current_user["sub"])
    else:
        # Admins can filter by location
        if location_id:
            query = query.eq("location_id", location_id)
    
    # Action filter
    if action:
        query = query.eq("action", action)
    
    response = query.execute()
    
    return response.data

@router.post("/")
async def create_activity_log(
    action: str,
    description: str,
    current_user: dict = Depends(get_current_user)
):
    """Create a new activity log entry"""
    supabase = get_supabase()
    
    # Get user details
    user_response = supabase.table("users").select("*").eq("id", current_user["sub"]).execute()
    
    if not user_response.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    user = user_response.data[0]
    
    # Get location name if user has a location
    location_name = None
    if user.get("location_id"):
        location_response = supabase.table("locations").select("name").eq("id", user["location_id"]).execute()
        if location_response.data:
            location_name = location_response.data[0]["name"]
    
    # Create log
    new_log = {
        "user_id": user["id"],
        "user_name": user["name"],
        "location_id": user.get("location_id"),
        "location_name": location_name,
        "action": action,
        "description": description
    }
    
    response = supabase.table("activity_logs").insert(new_log).execute()
    
    if not response.data:
        raise HTTPException(status_code=500, detail="Failed to create activity log")
    
    return response.data[0]

@router.get("/actions")
async def get_action_types(current_user: dict = Depends(get_current_admin)):
    """Get all distinct action types (Admin only)"""
    supabase = get_supabase()
    
    response = supabase.table("activity_logs").select("action").execute()
    
    actions = list(set(log["action"] for log in response.data))
    
    return {"actions": actions}
