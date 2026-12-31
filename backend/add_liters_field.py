"""
Add liters field to products table
"""
from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import text
from database import SessionLocal, engine

def add_liters_field():
    """Add liters column to products table"""
    db = SessionLocal()
    try:
        # Check if column exists
        result = db.execute(text("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='products' AND column_name='liters'
        """))
        
        if result.fetchone():
            print("✅ 'liters' column already exists")
            return
        
        # Add liters column
        print("Adding 'liters' column to products table...")
        db.execute(text("""
            ALTER TABLE products 
            ADD COLUMN liters DECIMAL(10, 2) DEFAULT 0
        """))
        db.commit()
        
        print("✅ Successfully added 'liters' column to products table")
        
        # Verify
        result = db.execute(text("SELECT COUNT(*) FROM products"))
        count = result.fetchone()[0]
        print(f"📊 Total products in table: {count}")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    print("🔧 Adding liters field to products table...")
    add_liters_field()
    print("✅ Done!")
