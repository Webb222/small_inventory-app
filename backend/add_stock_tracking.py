"""
Add stock_before and stock_after columns to sales table
Run this script once to update the database
"""
from sqlalchemy import text
from database import engine

def add_stock_columns():
    print("🔧 Adding stock_before and stock_after columns to sales table...")
    
    with engine.connect() as conn:
        # Add stock_before column
        try:
            conn.execute(text("""
                ALTER TABLE sales 
                ADD COLUMN IF NOT EXISTS stock_before INTEGER;
            """))
            print("✅ Added stock_before column")
        except Exception as e:
            print(f"⚠️  stock_before column might already exist: {e}")
        
        # Add stock_after column
        try:
            conn.execute(text("""
                ALTER TABLE sales 
                ADD COLUMN IF NOT EXISTS stock_after INTEGER;
            """))
            print("✅ Added stock_after column")
        except Exception as e:
            print(f"⚠️  stock_after column might already exist: {e}")
        
        conn.commit()
    
    print("✅ Database migration completed!")

if __name__ == "__main__":
    add_stock_columns()
