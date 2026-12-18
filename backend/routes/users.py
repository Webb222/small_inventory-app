"""
Users Management Routes - Admin only
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models.user import User as UserModel
from models.location import Location
from models.activity_log import ActivityLog
from schemas.user import User, UserCreate, UserUpdate
from auth import get_current_admin, get_password_hash

router = APIRouter()

@router.get("/", response_model=List[User])
async def get_all_users(
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Get all users (Admin only)"""
    users = db.query(UserModel).all()
    
    # Enrich with location names
    for user in users:
        if user.location_id:
            location = db.query(Location).filter(Location.id == user.location_id).first()
            user.location_name = location.name if location else "Unknown"
        else:
            user.location_name = "All Locations"
    
    return users

@router.get("/{user_id}", response_model=User)
async def get_user(
    user_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Get a single user by ID (Admin only)"""
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Add location name
    if user.location_id:
        location = db.query(Location).filter(Location.id == user.location_id).first()
        user.location_name = location.name if location else "Unknown"
    else:
        user.location_name = "All Locations"
    
    return user

@router.post("/", response_model=User, status_code=201)
async def create_user(
    user_create: UserCreate,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Create a new user (Admin only)"""
    # Check if username exists
    if db.query(UserModel).filter(UserModel.username == user_create.username).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists"
        )
    
    # Check if email exists
    if db.query(UserModel).filter(UserModel.email == user_create.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already exists"
        )
    
    # Hash password
    password_hash = get_password_hash(user_create.password)
    
    # Create user
    new_user = UserModel(
        username=user_create.username,
        email=user_create.email,
        password_hash=password_hash,
        name=user_create.name,
        role=user_create.role,
        location_id=user_create.location_id,
        is_active=False  # New users start inactive until admin activates them
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Log activity
    admin = db.query(UserModel).filter(UserModel.id == current_user["sub"]).first()
    log = ActivityLog(
        user_id=current_user["sub"],
        user_name=admin.name if admin else "Admin",
        user_role="admin",
        location_id=admin.location_id if admin else None,
        action="user_create",
        description=f"Created new user: {new_user.name} ({new_user.username})"
    )
    db.add(log)
    db.commit()
    
    return new_user

@router.put("/{user_id}", response_model=User)
async def update_user(
    user_id: int,
    user_update: UserUpdate,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Update a user (Admin only)"""
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Update fields
    update_data = user_update.dict(exclude_unset=True)
    
    # Check username uniqueness if updating
    if "username" in update_data and update_data["username"] != user.username:
        if db.query(UserModel).filter(UserModel.username == update_data["username"]).first():
            raise HTTPException(status_code=400, detail="Username already exists")
    
    # Check email uniqueness if updating
    if "email" in update_data and update_data["email"] != user.email:
        if db.query(UserModel).filter(UserModel.email == update_data["email"]).first():
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Hash password if updating
    if "password" in update_data:
        update_data["password_hash"] = get_password_hash(update_data.pop("password"))
    
    # Update user
    for field, value in update_data.items():
        setattr(user, field, value)
    
    db.commit()
    db.refresh(user)
    
    # Log activity
    admin = db.query(UserModel).filter(UserModel.id == current_user["sub"]).first()
    log = ActivityLog(
        user_id=current_user["sub"],
        user_name=admin.name if admin else "Admin",
        user_role="admin",
        location_id=admin.location_id if admin else None,
        action="user_update",
        description=f"Updated user: {user.name} ({user.username})"
    )
    db.add(log)
    db.commit()
    
    return user

@router.post("/{user_id}/activate")
async def activate_user(
    user_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Activate a user account (Admin only)"""
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.is_active:
        return {"message": "User is already active"}
    
    user.is_active = True
    db.commit()
    
    # Log activity
    admin = db.query(UserModel).filter(UserModel.id == current_user["sub"]).first()
    log = ActivityLog(
        user_id=current_user["sub"],
        user_name=admin.name if admin else "Admin",
        user_role="admin",
        location_id=admin.location_id if admin else None,
        action="user_activate",
        description=f"Activated user account: {user.name} ({user.username})"
    )
    db.add(log)
    db.commit()
    
    return {"message": f"User {user.username} has been activated"}

@router.post("/{user_id}/deactivate")
async def deactivate_user(
    user_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Deactivate a user account (Admin only)"""
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Prevent admin from deactivating themselves
    if user.id == current_user["sub"]:
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account"
        )
    
    if not user.is_active:
        return {"message": "User is already deactivated"}
    
    user.is_active = False
    db.commit()
    
    # Log activity
    admin = db.query(UserModel).filter(UserModel.id == current_user["sub"]).first()
    log = ActivityLog(
        user_id=current_user["sub"],
        user_name=admin.name if admin else "Admin",
        user_role="admin",
        location_id=admin.location_id if admin else None,
        action="user_deactivate",
        description=f"Deactivated user account: {user.name} ({user.username})"
    )
    db.add(log)
    db.commit()
    
    return {"message": f"User {user.username} has been deactivated"}

@router.delete("/{user_id}")
async def delete_user(
    user_id: int,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Delete a user (Admin only)"""
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Prevent admin from deleting themselves
    if user.id == current_user["sub"]:
        raise HTTPException(
            status_code=400,
            detail="You cannot delete your own account"
        )
    
    user_name = user.name
    user_username = user.username
    
    db.delete(user)
    db.commit()
    
    # Log activity
    admin = db.query(UserModel).filter(UserModel.id == current_user["sub"]).first()
    log = ActivityLog(
        user_id=current_user["sub"],
        user_name=admin.name if admin else "Admin",
        user_role="admin",
        location_id=admin.location_id if admin else None,
        action="user_delete",
        description=f"Deleted user: {user_name} ({user_username})"
    )
    db.add(log)
    db.commit()
    
    return {"message": f"User {user_username} has been deleted"}
