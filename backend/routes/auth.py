from fastapi import APIRouter, Depends, HTTPException, status
from datetime import timedelta
from sqlalchemy.orm import Session
from database import get_db
from schemas.user import UserLogin, Token, UserCreate, User
from models.user import User as UserModel
from models.activity_log import ActivityLog
from auth import verify_password, get_password_hash, create_access_token, get_current_user
from config import settings

router = APIRouter()

@router.post("/login", response_model=Token)
async def login(user_login: UserLogin, db: Session = Depends(get_db)):
    """Login user and return JWT token"""
    # Get user from database
    user = db.query(UserModel).filter(UserModel.username == user_login.username).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    # Check if account is active
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact your administrator."
        )
    
    # Verify password
    if not verify_password(user_login.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    # Create access token
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={
            "sub": str(user.id),  # Convert to string for JWT
            "username": user.username,
            "role": user.role,
            "location_id": user.location_id
        },
        expires_delta=access_token_expires
    )
    
    # Log activity
    # Get location name from location table
    from models.location import Location
    location = db.query(Location).filter(Location.id == user.location_id).first()
    location_name = location.name if location else "Unknown"
    
    log = ActivityLog(
        user_id=user.id,
        user_name=user.name,
        user_role=user.role,
        location_id=user.location_id,
        location_name=location_name,
        action="login",
        description=f"{user.name} logged in"
    )
    db.add(log)
    db.commit()
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "location_id": user.location_id,
            "location_name": location_name,
            "created_at": user.created_at
        }
    }

@router.post("/register", response_model=User)
async def register(user_create: UserCreate, db: Session = Depends(get_db)):
    """Public registration endpoint - creates inactive user pending admin approval"""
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
    
    # Prevent admin role registration
    if user_create.role == 'admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot register as admin"
        )
    
    # Hash password
    password_hash = get_password_hash(user_create.password)
    
    # Create user (inactive by default)
    new_user = UserModel(
        username=user_create.username,
        email=user_create.email,
        password_hash=password_hash,
        name=user_create.name,
        role='worker',  # Force worker role
        location_id=user_create.location_id,
        is_active=False  # Inactive until admin approves
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Log activity
    log = ActivityLog(
        user_id=new_user.id,
        user_name=new_user.name,
        user_role='worker',
        location_id=new_user.location_id,
        action="user_register",
        description=f"New user registered: {new_user.name} (pending approval)"
    )
    db.add(log)
    db.commit()
    
    return new_user

@router.get("/me", response_model=User)
async def get_current_user_info(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get current logged-in user information"""
    user = db.query(UserModel).filter(UserModel.id == current_user["sub"]).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return user

@router.post("/logout")
async def logout(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Logout user (log activity)"""
    user = db.query(UserModel).filter(UserModel.id == current_user["sub"]).first()
    
    if user:
        log = ActivityLog(
            user_id=user.id,
            user_name=user.name,
            location_id=user.location_id,
            action="logout",
            description=f"{user.name} logged out"
        )
        db.add(log)
        db.commit()
    
    return {"message": "Logged out successfully"}
