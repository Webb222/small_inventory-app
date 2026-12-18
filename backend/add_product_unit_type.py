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

def add_unit_type_column():
    db = SessionLocal()
    try:
        print("\n📦 Adding 'unit_type' column to products table...")
        print("=" * 80)
        
        # Check if column already exists
        result = db.execute(text("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='products' AND column_name='unit_type'
        """))
        
        if result.fetchone():
            print("✅ Column 'unit_type' already exists")
        else:
            # Add the column
            db.execute(text("""
                ALTER TABLE products 
                ADD COLUMN unit_type VARCHAR(20) DEFAULT 'pieces' NOT NULL
            """))
            db.commit()
            print("✅ Added 'unit_type' column (default: 'pieces')")
        
        # Update existing products based on their location
        print("\n🔄 Setting unit_type based on location...")
        
        # Get depot location ID
        result = db.execute(text("""
            SELECT id FROM locations WHERE is_depot = true
        """))
        depot = result.fetchone()
        
        if depot:
            depot_id = depot[0]
            
            # Set depot products to 'cartons'
            result = db.execute(text("""
                UPDATE products 
                SET unit_type = 'cartons' 
                WHERE location_id = :depot_id
            """), {"depot_id": depot_id})
            depot_count = result.rowcount
            db.commit()
            print(f"✅ Set {depot_count} depot products to 'cartons'")
            
            # Set retail products to 'pieces'
            result = db.execute(text("""
                UPDATE products 
                SET unit_type = 'pieces' 
                WHERE location_id != :depot_id
            """), {"depot_id": depot_id})
            retail_count = result.rowcount
            db.commit()
            print(f"✅ Set {retail_count} retail products to 'pieces'")
        else:
            print("⚠️ No depot location found")
        
        print("\n📋 Column Details:")
        print("   - Name: unit_type")
        print("   - Type: VARCHAR(20)")
        print("   - Values: 'cartons' (depot) or 'pieces' (retail)")
        print("   - Purpose: Clarifies what 'quantity' means per location")
        
        print("\n💡 Usage:")
        print("   Depot Product:")
        print("     - quantity: 50")
        print("     - unit_type: 'cartons'")
        print("     - Meaning: 50 cartons")
        print()
        print("   Retail Product:")
        print("     - quantity: 100")
        print("     - unit_type: 'pieces'")
        print("     - Meaning: 100 pieces")
        
        print("\n✅ Migration complete!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    add_unit_type_column()
