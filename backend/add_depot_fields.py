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

def add_depot_fields():
    db = SessionLocal()
    try:
        print("\n🏭 Adding Depot-Specific Fields")
        print("=" * 80)
        
        # Add unit_type column to products (units, cartons, packs, drums)
        try:
            db.execute(text("""
                ALTER TABLE products 
                ADD COLUMN IF NOT EXISTS unit_type VARCHAR(20) DEFAULT 'units'
            """))
            print("✅ Added unit_type column to products")
        except Exception as e:
            print(f"⚠️  unit_type column might already exist: {e}")
        
        # Add notes column for depot-specific info
        try:
            db.execute(text("""
                ALTER TABLE products 
                ADD COLUMN IF NOT EXISTS notes TEXT
            """))
            print("✅ Added notes column to products")
        except Exception as e:
            print(f"⚠️  notes column might already exist: {e}")
        
        # Add distribution_type column to sales (retail, wholesale, transfer)
        try:
            db.execute(text("""
                ALTER TABLE sales 
                ADD COLUMN IF NOT EXISTS distribution_type VARCHAR(20) DEFAULT 'retail'
            """))
            print("✅ Added distribution_type column to sales")
        except Exception as e:
            print(f"⚠️  distribution_type column might already exist: {e}")
        
        db.commit()
        
        print("\n" + "=" * 80)
        print("✅ Depot fields added successfully!")
        print("\n📝 New Fields:")
        print("   - products.unit_type (units/cartons/packs/drums)")
        print("   - products.notes (depot-specific notes)")
        print("   - sales.distribution_type (retail/wholesale/transfer)")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    add_depot_fields()
