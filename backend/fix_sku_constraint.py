import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Database connection
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def fix_sku_constraint():
    db = SessionLocal()
    try:
        print("\n🔧 Fixing SKU Constraint...")
        print("=" * 80)
        
        # Check current constraint
        result = db.execute(text("""
            SELECT constraint_name, constraint_type
            FROM information_schema.table_constraints
            WHERE table_name = 'products' AND constraint_name LIKE '%sku%'
        """))
        
        constraints = result.fetchall()
        print("Current SKU constraints:")
        for c in constraints:
            print(f"  - {c[0]} ({c[1]})")
        
        # Drop the unique constraint on SKU (globally unique)
        print("\n📝 Dropping global unique constraint on SKU...")
        db.execute(text("DROP INDEX IF EXISTS ix_products_sku CASCADE"))
        db.commit()
        print("✅ Dropped ix_products_sku")
        
        # Check if unique constraint exists
        result = db.execute(text("""
            SELECT conname 
            FROM pg_constraint 
            WHERE conrelid = 'products'::regclass 
            AND contype = 'u' 
            AND conname LIKE '%sku%'
        """))
        
        unique_constraints = result.fetchall()
        for uc in unique_constraints:
            print(f"Dropping unique constraint: {uc[0]}")
            db.execute(text(f"ALTER TABLE products DROP CONSTRAINT IF EXISTS {uc[0]} CASCADE"))
            db.commit()
        
        # Create a new composite unique constraint (SKU + Location)
        print("\n📝 Creating composite unique constraint (SKU + Location)...")
        db.execute(text("""
            CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku_location 
            ON products(sku, location_id)
        """))
        db.commit()
        print("✅ Created idx_products_sku_location (SKU unique per location)")
        
        # Create a regular index on SKU for faster lookups
        print("\n📝 Creating regular index on SKU for search...")
        db.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_products_sku_search 
            ON products(sku)
        """))
        db.commit()
        print("✅ Created idx_products_sku_search")
        
        print("\n" + "=" * 80)
        print("✅ SKU constraint fixed!")
        print("\n💡 New behavior:")
        print("   - Same SKU can exist at multiple locations")
        print("   - SKU is unique within each location")
        print("   - Example: 'LOC-ENG-001' can exist at both Depot and Aramoko")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    fix_sku_constraint()
