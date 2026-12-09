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
from routes import auth, products, activity_logs, sales
# TODO: Refactor these routes for SQLAlchemy
# from routes import locations

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="FastAPI backend for OilPro Inventory Management System"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files (CSS, JS, etc.) from parent directory
static_dir = os.path.join(os.path.dirname(__file__), "..")
app.mount("/static", StaticFiles(directory=static_dir, html=True), name="static")

@app.get("/")
def read_root():
    # Serve the main index.html from parent directory
    return FileResponse(os.path.join(static_dir, "index.html"))

@app.get("/health")
def health_check():
    return {"status": "healthy", "database": "postgresql"}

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

# Include routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}/auth", tags=["Authentication"])
app.include_router(products.router, prefix=f"{settings.API_V1_STR}/products", tags=["Products"])
app.include_router(activity_logs.router, prefix=f"{settings.API_V1_STR}/activity-logs", tags=["Activity Logs"])
app.include_router(sales.router, prefix=f"{settings.API_V1_STR}/sales", tags=["Sales"])
# TODO: Include these after refactoring
# app.include_router(locations.router, prefix=f"{settings.API_V1_STR}/locations", tags=["Locations"])

if __name__ == "__main__":
    import uvicorn
    # Get port from environment variable (Railway) or default to 8000
    port = int(os.getenv("PORT", 8000))
    # Listen on all network interfaces (0.0.0.0) to allow access from other devices
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
