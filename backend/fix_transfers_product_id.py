"""
Migration: Make product_id nullable in stock_transfers table
Since we now use inventory_id and master_product_id instead
"""
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv('DATABASE_URL')
if not DATABASE_URL:
    raise ValueError("DATABASE_URL not found in environment variables")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)

def run_migration():
    """Make product_id nullable"""
    db = SessionLocal()
    
    try:
        print("🔄 Updating stock_transfers table...")
        
        # Make product_id nullable (we don't use it anymore)
        try:
            db.execute(text("""
                ALTER TABLE stock_transfers 
                ALTER COLUMN product_id DROP NOT NULL
            """))
            print("✅ Made product_id column nullable")
        except Exception as e:
            print(f"⚠️  Could not make product_id nullable: {e}")
        
        db.commit()
        print("\n✅ Migration completed successfully!")
        
    except Exception as e:
        db.rollback()
        print(f"\n❌ Migration failed: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 60)
    print("🔧 FIX TRANSFERS TABLE - PRODUCT_ID")
    print("=" * 60)
    run_migration()
