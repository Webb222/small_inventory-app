from dotenv import load_dotenv
from pathlib import Path
import os

# Load .env from the same directory as this config.py file
env_path = Path(__file__).parent / '.env'
load_dotenv(dotenv_path=env_path)

from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")
    
    # JWT
    SECRET_KEY: str = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    
    # API
    API_V1_STR: str = os.getenv("API_V1_STR", "/api/v1")
    PROJECT_NAME: str = os.getenv("PROJECT_NAME", "OilPro Inventory API")
    
    # CORS - Allow all origins in production, specific in development
    ALLOWED_ORIGINS: str = os.getenv(
        "ALLOWED_ORIGINS", 
        "http://localhost:3000,http://localhost:5173,http://localhost:8000,http://127.0.0.1:8000"
    )
    
    # Environment
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    
    @property
    def allowed_origins_list(self):
        # In production on Railway, allow all origins for now
        # TODO: Restrict to your actual frontend domain after deployment
        if self.ENVIRONMENT == "production":
            return ["*"]  # Allow all origins - update this with your frontend URL
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",")]
    
    class Config:
        case_sensitive = True

settings = Settings()
