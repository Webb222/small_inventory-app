# Load environment variables FIRST before any other imports
from dotenv import load_dotenv
load_dotenv()

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from config import settings

# Import routes (refactored for SQLAlchemy)
from routes import auth, products, activity_logs, sales, users, transfers
# TODO: Refactor these routes for SQLAlchemy
# from routes import locations

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="FastAPI backend for Solard Heritage Seal Oil Management System"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files (CSS, JS, images, etc.) from parent directory
static_dir = os.path.join(os.path.dirname(__file__), "..")
app.mount("/static", StaticFiles(directory=static_dir, html=True), name="static")

# Also serve images directly
@app.get("/solard.jpeg")
def serve_logo():
    logo_path = os.path.join(static_dir, "solard.jpeg")
    if os.path.exists(logo_path):
        return FileResponse(logo_path, media_type="image/jpeg")
    return {"error": "Logo not found"}

@app.get("/")
def read_root():
    # Serve the main index.html from parent directory
    return FileResponse(os.path.join(static_dir, "index.html"))

@app.get("/health")
def health_check():
    return {"status": "healthy", "database": "postgresql"}

@app.get("/locations")
def get_locations():
    """Get all locations for login page"""
    from database import SessionLocal
    from sqlalchemy import text
    
    db = SessionLocal()
    try:
        result = db.execute(text("SELECT id, name, address, phone, manager, is_depot FROM locations ORDER BY id"))
        locations = []
        for row in result:
            locations.append({
                "id": row[0],
                "name": row[1],
                "address": row[2],
                "phone": row[3],
                "manager": row[4],
                "is_depot": row[5] if len(row) > 5 else False
            })
        return locations
    finally:
        db.close()

# Serve HTML files
@app.get("/{file_name}.html")
def serve_html(file_name: str):
    file_path = os.path.join(static_dir, f"{file_name}.html")
    if os.path.exists(file_path):
        return FileResponse(file_path)
    return {"error": "File not found"}

@app.get("/{file_name}.css")
def serve_css(file_name: str):
    file_path = os.path.join(static_dir, f"{file_name}.css")
    if os.path.exists(file_path):
        return FileResponse(file_path)
    return {"error": "File not found"}

@app.get("/{file_name}.js")
def serve_js(file_name: str):
    file_path = os.path.join(static_dir, f"{file_name}.js")
    if os.path.exists(file_path):
        return FileResponse(file_path)
    return {"error": "File not found"}

# Serve image files
@app.get("/{file_name}.{extension}")
def serve_images(file_name: str, extension: str):
    if extension in ['jpg', 'jpeg', 'png', 'gif', 'svg', 'ico', 'webp']:
        file_path = os.path.join(static_dir, f"{file_name}.{extension}")
        if os.path.exists(file_path):
            return FileResponse(file_path)
    return {"error": "File not found"}
def serve_js(file_name: str):
    file_path = os.path.join(static_dir, f"{file_name}.js")
    if os.path.exists(file_path):
        return FileResponse(file_path)
    return {"error": "File not found"}

# Import routers
from routes import auth, activity_logs, sales, users, transfers
from routes import products_compat as products  # Use compatibility layer
from routes import master_products, inventory  # New structure

# Include routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}/auth", tags=["Authentication"])
app.include_router(products.router, prefix=f"{settings.API_V1_STR}/products", tags=["Products (Compat)"])
app.include_router(master_products.router, prefix=f"{settings.API_V1_STR}/master-products", tags=["Master Products"])
app.include_router(inventory.router, prefix=f"{settings.API_V1_STR}/inventory", tags=["Product Inventory"])
app.include_router(activity_logs.router, prefix=f"{settings.API_V1_STR}/activity-logs", tags=["Activity Logs"])
app.include_router(sales.router, prefix=f"{settings.API_V1_STR}/sales", tags=["Sales"])
app.include_router(users.router, prefix=f"{settings.API_V1_STR}/users", tags=["Users"])
app.include_router(transfers.router, prefix=f"{settings.API_V1_STR}/transfers", tags=["Stock Transfers"])

if __name__ == "__main__":
    import uvicorn
    # Get port from environment variable (Railway) or default to 8000
    port = int(os.getenv("PORT", 8000))
    # Listen on all network interfaces (0.0.0.0) to allow access from other devices
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
