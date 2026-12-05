from fastapi import APIRouter, Depends, HTTPException, status
from datetime import timedelta
from database import get_supabase
from schemas.user import UserLogin, Token, UserCreate, User
from auth import verify_password, get_password_hash, create_access_token, get_current_user
from config import settings

router = APIRouter()

@router.post("/login", response_model=Token)
async def login(user_login: UserLogin):
    """Login user and return JWT token"""
    supabase = get_supabase()
    
    # Get user from database
    response = supabase.table("users").select("*").eq("username", user_login.username).execute()
    
    if not response.data or len(response.data) == 0:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    user = response.data[0]
    
    # Verify password
    if not verify_password(user_login.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    # Create access token
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={
            "sub": user["id"],
            "username": user["username"],
            "role": user["role"],
            "location_id": user["location_id"]
        },
        expires_delta=access_token_expires
    )
    
    # Log activity
    supabase.table("activity_logs").insert({
        "user_id": user["id"],
        "user_name": user["name"],
        "location_id": user["location_id"],
        "location_name": user.get("location_name"),
        "action": "login",
        "description": f"{user['name']} logged in"
    }).execute()
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "location_id": user["location_id"],
            "created_at": user["created_at"]
        }
    }

@router.post("/register", response_model=User)
async def register(user_create: UserCreate, current_user: dict = Depends(get_current_user)):
    """Register a new user (Admin only)"""
    # Only admins can create users
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    supabase = get_supabase()
    
    # Check if username exists
    response = supabase.table("users").select("id").eq("username", user_create.username).execute()
    if response.data and len(response.data) > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists"
        )
    
    # Check if email exists
    response = supabase.table("users").select("id").eq("email", user_create.email).execute()
    if response.data and len(response.data) > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already exists"
        )
    
    # Hash password
    password_hash = get_password_hash(user_create.password)
    
    # Create user
    new_user = {
        "username": user_create.username,
        "email": user_create.email,
        "password_hash": password_hash,
        "name": user_create.name,
        "role": user_create.role,
        "location_id": user_create.location_id
    }
    
    response = supabase.table("users").insert(new_user).execute()
    
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create user"
        )
    
    return response.data[0]

@router.get("/me", response_model=User)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """Get current logged-in user information"""
    supabase = get_supabase()
    
    response = supabase.table("users").select("*").eq("id", current_user["sub"]).execute()
    
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return response.data[0]

@router.post("/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    """Logout user (log activity)"""
    supabase = get_supabase()
    
    # Get user details
    response = supabase.table("users").select("*").eq("id", current_user["sub"]).execute()
    
    if response.data:
        user = response.data[0]
        # Log activity
        supabase.table("activity_logs").insert({
            "user_id": user["id"],
            "user_name": user["name"],
            "location_id": user["location_id"],
            "location_name": user.get("location_name"),
            "action": "logout",
            "description": f"{user['name']} logged out"
        }).execute()
    
    return {"message": "Logged out successfully"}
