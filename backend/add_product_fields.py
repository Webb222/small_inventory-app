"""
Migration: Add oil_type, brand, and liters columns to products table
"""
from sqlalchemy import create_engine, Column, String, Numeric, text
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Database connection
DATABASE_URL = os.getenv('DATABASE_URL')
if not DATABASE_URL:
    raise ValueError("DATABASE_URL not found in environment variables")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)

def run_migration():
    """Add new product classification fields"""
    db = SessionLocal()
    
    try:
        print("🔄 Adding new product fields...")
        
        # Add oil_type column
        try:
            db.execute(text("""
                ALTER TABLE products 
                ADD COLUMN oil_type VARCHAR(50) DEFAULT 'Seal Oil'
            """))
            print("✅ Added oil_type column")
        except Exception as e:
            if 'already exists' in str(e).lower() or 'duplicate column' in str(e).lower():
                print("⚠️  oil_type column already exists")
            else:
                raise
        
        # Add brand column
        try:
            db.execute(text("""
                ALTER TABLE products 
                ADD COLUMN brand VARCHAR(100) DEFAULT 'Total'
            """))
            print("✅ Added brand column")
        except Exception as e:
            if 'already exists' in str(e).lower() or 'duplicate column' in str(e).lower():
                print("⚠️  brand column already exists")
            else:
                raise
        
        # Add liters column if not exists
        try:
            db.execute(text("""
                ALTER TABLE products 
                ADD COLUMN liters NUMERIC(5,2) DEFAULT 0.00
            """))
            print("✅ Added/updated liters column")
        except Exception as e:
            if 'already exists' in str(e).lower() or 'duplicate column' in str(e).lower():
                print("⚠️  liters column already exists")
            else:
                raise
        
        db.commit()
        print("\n✅ Migration completed successfully!")
        
        # Show current structure
        result = db.execute(text("SELECT COUNT(*) FROM products"))
        count = result.scalar()
        print(f"\n📊 Total products in database: {count}")
        
        if count > 0:
            print("\n⚠️  Note: Existing products have default values:")
            print("   - oil_type: 'Seal Oil'")
            print("   - brand: 'Total'")
            print("   - liters: 0.00")
            print("\n   You may want to update these manually for existing products.")
        
    except Exception as e:
        db.rollback()
        print(f"\n❌ Migration failed: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 60)
    print("🔧 PRODUCT FIELDS MIGRATION")
    print("=" * 60)
    run_migration()
