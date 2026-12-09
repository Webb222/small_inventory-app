"""
OPTIMIZED Database Configuration
- Uses direct connection instead of pooler
- Aggressive connection pooling
- Connection keep-alive
"""
from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import create_engine, event, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import QueuePool
import logging

from config import settings

# Verify DATABASE_URL is set
if not settings.DATABASE_URL:
    raise ValueError("DATABASE_URL is not set in environment variables!")

# Check connection type
is_pooler = 'pooler.supabase.com' in settings.DATABASE_URL
is_direct = 'db.' in settings.DATABASE_URL or 'aws-0' in settings.DATABASE_URL

connection_url = settings.DATABASE_URL

# If using pooler, suggest direct connection
if is_pooler:
    logging.warning("⚠️  Using POOLER connection - this may be slow!")
    logging.warning("💡 Get direct connection URL from Supabase Dashboard → Database → Connection String")
    
    # Optimize for pooler
    engine = create_engine(
        connection_url,
        poolclass=QueuePool,
        pool_size=10,                # More connections
        max_overflow=5,              
        pool_timeout=30,          
        pool_recycle=300,            # Recycle every 5 minutes (pooler timeout)
        pool_pre_ping=True,          # Test connections before use
        echo=False,
        connect_args={
            "connect_timeout": 10,
            "options": "-c statement_timeout=30000"  # 30 second query timeout
        }
    )
else:
    # Direct connection - use aggressive pooling
    engine = create_engine(
        connection_url,
        poolclass=QueuePool,
        pool_size=20,                # Larger pool
        max_overflow=10,
        pool_timeout=30,
        pool_recycle=1800,           # 30 minutes
        pool_pre_ping=True,
        echo=False,
        connect_args={
            "connect_timeout": 10,
            "keepalives": 1,
            "keepalives_idle": 30,
            "keepalives_interval": 10,
            "keepalives_count": 5,
            "options": "-c statement_timeout=30000"  # 30 second query timeout
        }
    )

# Keep connections warm
@event.listens_for(engine, "connect")
def receive_connect(dbapi_conn, connection_record):
    """Keep connection alive and warm"""
    connection_record.info['pid'] = dbapi_conn.get_backend_pid()

# Create session factory with optimizations
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    expire_on_commit=False  # Prevent lazy loading after commit
)

Base = declarative_base()

def get_db():
    """Dependency to get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Warm up connection pool on startup
def warmup_pool():
    """Pre-create connections to avoid cold start"""
    print("🔥 Warming up connection pool...")
    try:
        conn = engine.connect()
        conn.execute(text("SELECT 1"))
        conn.close()
        print("✅ Connection pool ready")
    except Exception as e:
        print(f"⚠️  Pool warmup failed: {e}")

# Keep database awake (for free tier)
def keep_alive():
    """Send periodic query to prevent database sleep"""
    try:
        conn = engine.connect()
        conn.execute(text("SELECT 1"))
        conn.close()
    except Exception as e:
        logging.error(f"Keep-alive failed: {e}")
