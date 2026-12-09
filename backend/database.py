from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import QueuePool

# Import config AFTER all other imports to ensure .env is loaded
from config import settings

# Verify DATABASE_URL is set
if not settings.DATABASE_URL:
    raise ValueError("DATABASE_URL is not set in environment variables!")

# Check if using pooler (pgBouncer) or direct connection
is_pooler = 'pooler.supabase.com' in settings.DATABASE_URL

# Create database engine with optimized connection pooling
if is_pooler:
    # Pooler (pgBouncer) configuration - simpler settings
    engine = create_engine(
        settings.DATABASE_URL,
        poolclass=QueuePool,
        pool_size=5,              # Smaller pool for pooler
        max_overflow=10,          
        pool_timeout=30,          
        pool_recycle=1800,        # Recycle every 30 minutes
        pool_pre_ping=True,       
        echo=False,
    )
else:
    # Direct connection configuration - full settings
    engine = create_engine(
        settings.DATABASE_URL,
        poolclass=QueuePool,
        pool_size=10,
        max_overflow=20,
        pool_timeout=30,
        pool_recycle=3600,
        pool_pre_ping=True,
        echo=False,
        connect_args={
            "connect_timeout": 10,
            "keepalives": 1,
            "keepalives_idle": 30,
            "keepalives_interval": 10,
            "keepalives_count": 5,
        }
    )

# Create session factory
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    expire_on_commit=False  # Prevent lazy loading after commit
)

# Base class for models
Base = declarative_base()

# Dependency to get database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
