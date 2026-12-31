"""
Migration: Add oil_type and brand columns to master_products table
"""
from sqlalchemy import create_engine, text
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
    """Add new fields to master_products table"""
    db = SessionLocal()
    
    try:
        print("🔄 Adding oil_type and brand to master_products table...")
        
        # Add oil_type column
        try:
            db.execute(text("""
                ALTER TABLE master_products 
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
                ALTER TABLE master_products 
                ADD COLUMN brand VARCHAR(100) DEFAULT 'Total'
            """))
            print("✅ Added brand column")
        except Exception as e:
            if 'already exists' in str(e).lower() or 'duplicate column' in str(e).lower():
                print("⚠️  brand column already exists")
            else:
                raise
        
        db.commit()
        print("\n✅ Migration completed successfully!")
        
        # Show current structure
        result = db.execute(text("SELECT COUNT(*) FROM master_products"))
        count = result.scalar()
        print(f"\n📊 Total master products in database: {count}")
        
    except Exception as e:
        db.rollback()
        print(f"\n❌ Migration failed: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 60)
    print("🔧 MASTER PRODUCTS TABLE MIGRATION")
    print("=" * 60)
    run_migration()
