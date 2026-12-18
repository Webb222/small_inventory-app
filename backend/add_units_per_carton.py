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

def add_units_per_carton_column():
    db = SessionLocal()
    try:
        print("\n📦 Adding 'units_per_carton' column to products table...")
        print("=" * 80)
        
        # Check if column already exists
        result = db.execute(text("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='products' AND column_name='units_per_carton'
        """))
        
        if result.fetchone():
            print("✅ Column 'units_per_carton' already exists")
            return
        
        # Add the column with default value of 12
        db.execute(text("""
            ALTER TABLE products 
            ADD COLUMN units_per_carton INTEGER DEFAULT 12 NOT NULL
        """))
        
        db.commit()
        print("✅ Added 'units_per_carton' column (default: 12)")
        
        # Update existing products to have the default value
        db.execute(text("""
            UPDATE products 
            SET units_per_carton = 12 
            WHERE units_per_carton IS NULL
        """))
        
        db.commit()
        
        print("\n📋 Column Details:")
        print("   - Name: units_per_carton")
        print("   - Type: INTEGER")
        print("   - Default: 12 pieces per carton")
        print("   - Purpose: Defines how many pieces/units are in one carton")
        
        print("\n💡 Usage:")
        print("   - Depot stores: 10 cartons of Product X (units_per_carton = 20)")
        print("   - Retail gets: 200 pieces (10 cartons × 20 pieces)")
        print("   - Retail sells: Individual pieces to customers")
        
        print("\n✅ Schema update complete!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    add_units_per_carton_column()
