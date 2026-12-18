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

def clear_all_products():
    db = SessionLocal()
    try:
        print("\n🗑️  Clearing All Products from Database...")
        print("=" * 80)
        
        # Count current products
        result = db.execute(text("SELECT COUNT(*) as count FROM products"))
        count = result.fetchone().count
        
        print(f"Found {count} product(s) in database")
        
        if count == 0:
            print("✅ Database already clean - no products to delete")
            return
        
        # Show products by location before deletion
        result = db.execute(
            text("""
                SELECT l.name, COUNT(p.id) as product_count
                FROM locations l
                LEFT JOIN products p ON l.id = p.location_id
                GROUP BY l.name
                HAVING COUNT(p.id) > 0
                ORDER BY l.name
            """)
        )
        
        locations_with_products = result.fetchall()
        
        if locations_with_products:
            print("\nProducts by location:")
            for location in locations_with_products:
                print(f"  - {location.name}: {location.product_count} products")
        
        # Check for sales records
        result = db.execute(text("SELECT COUNT(*) as count FROM sales"))
        sales_count = result.fetchone().count
        
        if sales_count > 0:
            print(f"\n⚠️  Found {sales_count} sales record(s) that reference products")
            print("   Deleting sales records first...")
            db.execute(text("DELETE FROM sales"))
            print(f"   ✅ Deleted {sales_count} sales records")
        
        # Delete all products
        print(f"\n🗑️  Deleting all {count} products...")
        db.execute(text("DELETE FROM products"))
        db.commit()
        
        # Verify deletion
        result = db.execute(text("SELECT COUNT(*) as count FROM products"))
        remaining = result.fetchone().count
        
        if remaining == 0:
            print("✅ All products deleted successfully!")
            print("\n💡 Next step: Add products to depot (Ido Shop)")
            print("   Run: python backend/add_depot_products.py")
        else:
            print(f"⚠️  Warning: {remaining} products still remain")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    clear_all_products()
