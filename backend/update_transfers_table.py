"""
Migration: Update stock_transfers table for new master_products structure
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
    """Update stock_transfers table"""
    db = SessionLocal()
    
    try:
        print("🔄 Updating stock_transfers table...")
        
        # Add inventory_id column (replaces product_id)
        try:
            db.execute(text("""
                ALTER TABLE stock_transfers 
                ADD COLUMN inventory_id INTEGER
            """))
            print("✅ Added inventory_id column")
        except Exception as e:
            if 'already exists' in str(e).lower():
                print("⚠️  inventory_id column already exists")
            else:
                raise
        
        # Add master_product_id column
        try:
            db.execute(text("""
                ALTER TABLE stock_transfers 
                ADD COLUMN master_product_id INTEGER
            """))
            print("✅ Added master_product_id column")
        except Exception as e:
            if 'already exists' in str(e).lower():
                print("⚠️  master_product_id column already exists")
            else:
                raise
        
        db.commit()
        print("\n✅ Migration completed successfully!")
        
        # Show current structure
        result = db.execute(text("SELECT COUNT(*) FROM stock_transfers"))
        count = result.scalar()
        print(f"\n📊 Total transfers in database: {count}")
        
    except Exception as e:
        db.rollback()
        print(f"\n❌ Migration failed: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 60)
    print("🔧 STOCK TRANSFERS TABLE MIGRATION")
    print("=" * 60)
    run_migration()
