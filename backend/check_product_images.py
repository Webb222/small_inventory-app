"""
Check product image URLs in database
"""
from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import text
from database import SessionLocal

def check_images():
    """Check product columns and data"""
    db = SessionLocal()
    try:
        # First, get column names
        result = db.execute(text("""
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'products'
            ORDER BY ordinal_position
        """))
        
        columns = result.fetchall()
        print("\n📋 Products table columns:")
        print("-" * 50)
        for col_name, col_type in columns:
            print(f"  - {col_name}: {col_type}")
        
        print("\n" + "=" * 50)
        
        # Get all data from products
        result = db.execute(text("SELECT * FROM products LIMIT 3"))
        products = result.fetchall()
        
        if products:
            print(f"\n📦 Sample products (first 3):")
            print("-" * 50)
            for p in products:
                print(f"\n{p}")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    check_images()
